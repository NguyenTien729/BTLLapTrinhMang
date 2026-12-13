const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { startDatabase, stopDatabase } = require("./helpers/database");
require("../src/models/User");
const Message = require("../src/models/Message");
const Conversation = require("../src/models/Conversation");
const service = require("../src/services/messageService");
let conversation;
const userId = new mongoose.Types.ObjectId();
before(async () => {
    await startDatabase();
    await Message.init();
    conversation = await Conversation.create({ members: [userId] });
});
after(stopDatabase);
test("cursor pages are stable with identical timestamps and concurrent inserts", async () => {
    const createdAt = new Date("2026-01-01");
    const originals = await Message.insertMany(
        Array.from({ length: 75 }, (_, i) => ({
            conversationId: conversation._id,
            sender: userId,
            text: "history " + i,
            createdAt,
        })),
    );
    let page = await service.getConversationMessages({ conversationId: conversation._id, userId, limit: 11 });
    const seen = page.messages.map((m) => String(m._id));
    await Message.create({ conversationId: conversation._id, sender: userId, text: "arrived during pagination" });
    while (page.hasMore) {
        page = await service.getConversationMessages({
            conversationId: conversation._id,
            userId,
            limit: 11,
            before: page.nextCursor,
        });
        seen.push(...page.messages.map((m) => String(m._id)));
    }
    assert.equal(seen.length, 75);
    assert.equal(new Set(seen).size, 75);
    assert.deepEqual(new Set(seen), new Set(originals.map((m) => String(m._id))));
    await assert.rejects(
        service.getConversationMessages({ conversationId: conversation._id, userId, before: "broken" }),
        (e) => e.statusCode === 400,
    );
    await assert.rejects(
        service.getConversationMessages({ conversationId: conversation._id, userId: new mongoose.Types.ObjectId() }),
        (e) => e.statusCode === 403,
    );
});
test("reconnect sync pages include new messages, edits and recalls", async () => {
    const before = new Date(Date.now() - 1000).toISOString();
    const old = await Message.findOne({ conversationId: conversation._id });
    await service.editMessage({ messageId: old._id, userId, newText: "changed offline" });
    const recalled = await Message.create({ conversationId: conversation._id, sender: userId, text: "private" });
    await service.recallMessage({ messageId: recalled._id, userId });
    const added = await Message.insertMany(
        Array.from({ length: 105 }, () => ({ conversationId: conversation._id, sender: userId, text: "offline" })),
    );
    let page = await service.getConversationMessages({
        conversationId: conversation._id,
        userId,
        since: before,
        limit: 10,
    });
    const messages = [...page.messages],
        until = page.syncedAt;
    while (page.hasMore) {
        page = await service.getConversationMessages({
            conversationId: conversation._id,
            userId,
            since: before,
            until,
            after: page.nextCursor,
            limit: 10,
        });
        messages.push(...page.messages);
    }
    assert.equal(new Set(messages.map((m) => String(m._id))).size, messages.length);
    for (const m of added) assert.ok(messages.some((row) => String(row._id) === String(m._id)));
    assert.equal(messages.find((m) => String(m._id) === String(old._id)).text, "changed offline");
    assert.equal(messages.find((m) => String(m._id) === String(recalled._id)).isRecall, true);
    assert.deepEqual(messages.find((m) => String(m._id) === String(recalled._id)).editHistory, []);
});
test("text index supports word search; substring search preserves literal punctuation", async () => {
    await Message.create({ conversationId: conversation._id, sender: userId, text: "café needle.*literal" });
    const text = await service.searchMessages({
        userId,
        conversationId: conversation._id,
        query: "cafe",
        mode: "text",
    });
    assert.equal(text.total, 1);
    const literal = await service.searchMessages({
        userId,
        conversationId: conversation._id,
        query: ".*",
        mode: "substring",
    });
    assert.equal(literal.total, 1);
    let page = await service.searchMessages({
        userId,
        conversationId: conversation._id,
        query: "offline",
        mode: "text",
        limit: 7,
    });
    const ids = page.messages.map((m) => String(m._id));
    while (page.hasMore) {
        page = await service.searchMessages({
            userId,
            conversationId: conversation._id,
            query: "offline",
            mode: "text",
            limit: 7,
            before: page.nextCursor,
        });
        ids.push(...page.messages.map((m) => String(m._id)));
    }
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(
        (await service.searchMessages({ userId: new mongoose.Types.ObjectId(), query: "cafe", mode: "text" })).total,
        0,
    );
});
