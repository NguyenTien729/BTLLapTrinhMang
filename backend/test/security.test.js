const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { startDatabase, stopDatabase } = require("./helpers/database");
process.env.JWT_SECRET = "security-tests-only-secret-with-more-than-32-bytes";
const app = require("../src/app");
const User = require("../src/models/User");
const Upload = require("../src/models/Upload");
const Conversation = require("../src/models/Conversation");
const service = require("../src/services/messageService");
const { issueToken } = require("../src/controllers/authController");
let server, base, alice, bob, outsider, conversation, file;
const uploadedPaths = [];
async function call(route, user, options = {}) {
    return fetch(base + route, {
        ...options,
        headers: { ...(user ? { Authorization: "Bearer " + issueToken(user) } : {}), ...options.headers },
    });
}
before(async () => {
    await startDatabase();
    [alice, bob, outsider] = await User.create(
        ["alice", "bob", "outsider"].map((username) => ({
            username,
            email: username + "@example.com",
            passwordHash: "test-only",
        })),
    );
    conversation = await Conversation.create({ members: [alice._id, bob._id] });
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    base = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await Promise.allSettled(uploadedPaths.map((filename) => fs.unlink(filename)));
    await stopDatabase();
});
test("upload ownership, trusted metadata and conversation download permissions", async () => {
    const form = new FormData();
    form.append("file", new Blob(["private contents"], { type: "text/plain" }), "private.txt");
    const response = await call("/api/uploads", alice, { method: "POST", body: form });
    assert.equal(response.status, 201);
    file = (await response.json()).data;
    uploadedPaths.push(path.join(__dirname, "../uploads", path.basename(file.url)));
    assert.ok(await Upload.exists({ url: file.url, owner: alice._id }));
    assert.equal((await call(file.url)).status, 401);
    assert.equal((await call(file.url, outsider)).status, 404);
    assert.equal((await call(file.url, bob)).status, 404);
    assert.equal((await call(file.url, alice)).status, 200);
    await assert.rejects(
        service.createMessage({
            conversationId: conversation._id,
            senderId: bob._id,
            attachments: [{ url: file.url }],
        }),
        (e) => e.statusCode === 400,
    );
    await assert.rejects(
        service.createMessage({
            conversationId: conversation._id,
            senderId: alice._id,
            attachments: [{ url: "/uploads/missing.txt" }],
        }),
        (e) => e.statusCode === 400,
    );
    const message = await service.createMessage({
        conversationId: conversation._id,
        senderId: alice._id,
        attachments: [{ url: file.url, fileName: "fake.html", mimeType: "text/html", fileSize: 1, fileType: "image" }],
    });
    assert.equal(message.attachments[0].fileName, "private.txt");
    assert.equal(message.attachments[0].mimeType, "text/plain");
    assert.equal(message.attachments[0].fileSize, 16);
    const download = await call(file.url, bob);
    assert.equal(download.status, 200);
    assert.equal(await download.text(), "private contents");
    assert.match(download.headers.get("content-disposition"), /^attachment/);
    assert.equal(download.headers.get("cache-control"), "private, no-store");
    assert.equal((await call(file.url, outsider)).status, 404);
    await Conversation.updateOne({ _id: conversation._id }, { $pull: { members: bob._id } });
    assert.equal((await call(file.url, bob)).status, 404);
    await Conversation.updateOne({ _id: conversation._id }, { $push: { members: bob._id } });
    await service.recallMessage({ messageId: message._id, userId: alice._id });
    assert.equal((await call(file.url, bob)).status, 404);
});
test("HTTP headers and authentication rate limit", async () => {
    const health = await call("/api/health");
    assert.equal(health.headers.get("x-content-type-options"), "nosniff");
    assert.ok(health.headers.get("content-security-policy"));
    assert.equal(health.headers.get("x-powered-by"), null);
    let response;
    for (let i = 0; i < 31; i++)
        response = await call("/api/auth/login", null, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
        });
    assert.equal(response.status, 429);
    assert.ok(response.headers.get("retry-after"));
});
test("video upload, persisted message type, metadata and protected download", async () => {
    for (const [extension, mimeType] of [
        ["mp4", "video/mp4"],
        ["webm", "video/webm"],
        ["ogv", "video/ogg"],
        ["mov", "video/quicktime"],
    ]) {
        const form = new FormData();
        form.append("file", new Blob(["video-upload-test"], { type: mimeType }), "clip." + extension);
        const response = await call("/api/uploads", alice, { method: "POST", body: form });
        assert.equal(response.status, 201);
        const upload = (await response.json()).data;
        uploadedPaths.push(path.join(__dirname, "../uploads", path.basename(upload.url)));
        assert.equal(upload.type, "video");
        const message = await service.createMessage({
            conversationId: conversation._id,
            senderId: alice._id,
            attachments: [{ url: upload.url, fileType: "image" }],
        });
        assert.equal(message.type, "video");
        assert.equal(message.attachments[0].fileType, "video");
        assert.equal(message.attachments[0].mimeType, mimeType);
        const history = await service.getConversationMessages({ conversationId: conversation._id, userId: bob._id });
        assert.equal(history.messages.find((m) => String(m._id) === String(message._id)).type, "video");
        assert.equal((await call(upload.url)).status, 401);
        assert.equal((await call(upload.url, outsider)).status, 404);
        assert.equal((await call(upload.url, bob)).status, 200);
    }
    const invalid = new FormData();
    invalid.append("file", new Blob(["invalid"], { type: "video/mp4" }), "wrong.txt");
    assert.equal((await call("/api/uploads", alice, { method: "POST", body: invalid })).status, 400);
});
test("socket internal errors are masked and throttling survives another socket", async () => {
    const bindSocket = require("../src/socket/chatSocket");
    const handlers = {};
    const userId = "socket-security-test";
    const socket = {
        userId,
        on: (event, handler) => {
            handlers[event] = handler;
        },
    };
    bindSocket({}, socket);
    const original = service.requireMember;
    const log = console.error;
    try {
        service.requireMember = async () => {
            throw new Error("private database credentials");
        };
        console.error = () => {};
        let response;
        await handlers["conversation:join"]({}, (result) => {
            response = result;
        });
        assert.equal(response.statusCode, 500);
        assert.ok(!response.message.includes("credentials"));
        const limit = require("../src/middleware/socketRateLimit");
        for (let i = 0; i < 179; i++) limit(userId);
        // Registering a second socket for this user must not reset the budget.
        bindSocket({}, socket);
        await handlers["conversation:join"]({}, (result) => {
            response = result;
        });
        assert.equal(response.statusCode, 429);
    } finally {
        service.requireMember = original;
        console.error = log;
    }
});
test("presence audiences only contain users sharing conversations", async () => {
    const { registerPresence, resetPresence } = require("../src/socket/presenceSocket");
    const events = [];
    const handlers = {};
    const socket = {
        userId: String(alice._id),
        id: "presence-test",
        connected: true,
        on: (event, handler) => {
            handlers[event] = handler;
        },
        emit: (event, data) => events.push({ event, data }),
    };
    let rooms;
    let resolveOnline;
    const online = new Promise((resolve) => {
        resolveOnline = resolve;
    });
    const io = {
        to: (ids) => {
            rooms = ids;
            return { emit: () => resolveOnline() };
        },
    };
    try {
        registerPresence(io, socket);
        await online;
        assert.ok(rooms.includes("user:" + bob._id));
        assert.ok(!rooms.includes("user:" + outsider._id));
    } finally {
        handlers.disconnect?.();
        resetPresence();
    }
});
