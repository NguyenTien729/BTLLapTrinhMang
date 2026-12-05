import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import useChat from "../src/hooks/useChat.js";
const require = createRequire(import.meta.url);
const { startDatabase, stopDatabase } = require("../../backend/test/helpers/database");

test(
    "React reconnect catches up beyond one page and updates previously loaded edits and recalls",
    { timeout: 30000 },
    async (t) => {
        process.env.JWT_SECRET = "reconnect-test-secret-with-more-than-32-bytes";
        const names = ["window", "document", "sessionStorage", "location", "IS_REACT_ACT_ENVIRONMENT"];
        const originals = new Map(names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
        const nativeFetch = globalThis.fetch;
        let server, io, root, dom;
        t.after(async () => {
            if (root) await act(() => root.unmount());
            if (io) await new Promise((resolve) => io.close(resolve));
            if (server?.listening) await new Promise((resolve) => server.close(resolve));
            await stopDatabase();
            globalThis.fetch = nativeFetch;
            dom?.window.close();
            for (const [name, descriptor] of originals)
                if (descriptor) Object.defineProperty(globalThis, name, descriptor);
                else delete globalThis[name];
        });
        await startDatabase();
        const User = require("../../backend/src/models/User"),
            Message = require("../../backend/src/models/Message"),
            Conversation = require("../../backend/src/models/Conversation");
        await Promise.all([User.init(), Message.init(), Conversation.init()]);
        const [alice, bob] = await User.create(
            ["alice", "bob"].map((username) => ({
                username,
                email: username + "@example.com",
                passwordHash: "test-only",
            })),
        );
        const conversation = await Conversation.create({ members: [alice._id, bob._id] });
        const old = await Message.insertMany(
            Array.from({ length: 65 }, (_, i) => ({
                conversationId: conversation._id,
                sender: bob._id,
                text: "history " + i,
                createdAt: new Date(Date.now() - 100000 + i * 100),
                updatedAt: new Date(Date.now() - 100000 + i * 100),
            })),
        );
        const app = require("../../backend/src/app");
        server = require("node:http").createServer(app);
        io = require("../../backend/src/socket")(server);
        app.set("io", io);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        const base = "http://127.0.0.1:" + server.address().port;
        dom = new JSDOM('<div id="root"></div>', { url: base });
        for (const name of names)
            Object.defineProperty(globalThis, name, {
                value: name === "IS_REACT_ACT_ENVIRONMENT" ? true : dom.window[name],
                configurable: true,
                writable: true,
            });
        globalThis.fetch = (url, options) => nativeFetch(new URL(url, base), options);
        const token = require("../../backend/src/controllers/authController").issueToken(alice);
        const session = { token, user: { ...alice.toJSON(), id: String(alice._id) } };
        let api;
        const errors = [];
        function Harness() {
            api = useChat(session, String(conversation._id), (error) => errors.push(error), []);
            return null;
        }
        root = createRoot(document.querySelector("#root"));
        await act(() => root.render(React.createElement(Harness)));
        async function until(check) {
            for (let i = 0; i < 150; i++) {
                if (check()) return;
                await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
            }
            throw new Error("Timed out: " + errors.join("; "));
        }
        await until(() => api.data.conversations[0]?.historyLoaded && !api.loading);
        await act(() => api.loadHistory(String(conversation._id), api.data.conversations[0].nextCursor));
        assert.equal(api.data.conversations[0].messages.length, 60);
        await act(() => api.socket.current.disconnect());
        const service = require("../../backend/src/services/messageService");
        await service.editMessage({ messageId: old[10]._id, userId: bob._id, newText: "edited while offline" });
        await service.recallMessage({ messageId: old[11]._id, userId: bob._id });
        const added = await Message.insertMany(
            Array.from({ length: 105 }, (_, i) => ({
                conversationId: conversation._id,
                sender: bob._id,
                text: "missed " + i,
            })),
        );
        await act(() => api.socket.current.connect());
        await until(
            () =>
                api.connected &&
                !api.loading &&
                added.every((m) => api.data.conversations[0].messages.some((row) => row.id === String(m._id))),
        );
        const messages = api.data.conversations[0].messages;
        assert.equal(messages.find((m) => m.id === String(old[10]._id)).text, "edited while offline");
        assert.equal(messages.find((m) => m.id === String(old[11]._id)).isRecall, true);
        assert.equal(new Set(messages.map((m) => m.id)).size, messages.length);
        assert.ok(messages.length >= 165);
    },
);
