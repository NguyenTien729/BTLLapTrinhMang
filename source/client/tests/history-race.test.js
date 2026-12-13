import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import useChat from "../src/hooks/useChat.js";

test("delayed history preserves realtime messages in useChat", { timeout: 20000 }, async (t) => {
    const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost" });
    const names = ["window", "document", "sessionStorage", "IS_REACT_ACT_ENVIRONMENT"];
    const originals = new Map(names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const fetchBefore = globalThis.fetch;
    for (const name of names)
        Object.defineProperty(globalThis, name, {
            value: name === "IS_REACT_ACT_ENVIRONMENT" ? true : dom.window[name],
            configurable: true,
            writable: true,
        });
    let api,
        resolveHistory,
        calls = 0;
    globalThis.fetch = () => {
        calls++;
        return new Promise((resolve) => {
            resolveHistory = resolve;
        });
    };
    function Harness() {
        api = useChat(null, null, () => {}, []);
        return null;
    }
    const root = createRoot(document.querySelector("#root"));
    t.after(async () => {
        await act(() => root.unmount());
        globalThis.fetch = fetchBefore;
        dom.window.close();
        for (const [name, descriptor] of originals)
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
    });
    await act(() => root.render(React.createElement(Harness)));
    const original = {
        _id: "m1",
        conversationId: "c1",
        sender: "u1",
        text: "old",
        createdAt: "2026-01-01",
        updatedAt: "2026-01-01T00:00:00Z",
    };
    await act(() => api.setData({ people: [], conversations: [{ id: "c1", messages: [], unread: 0 }] }));
    let pending, duplicate;
    await act(() => {
        pending = api.loadHistory("c1");
        duplicate = api.loadHistory("c1");
    });
    assert.equal(calls, 1);
    await act(() => {
        api.receive({ ...original, text: "edited live", isEdited: true, updatedAt: "2026-01-01T00:00:01Z" });
        api.receive({ _id: "m2", conversationId: "c1", sender: "u2", text: "new live", createdAt: "2026-01-02" });
    });
    await act(async () => {
        resolveHistory({
            ok: true,
            json: async () => ({
                data: { messages: [original], hasMore: true, nextCursor: "older", syncedAt: "2026-01-02T00:00:00Z" },
            }),
        });
        await Promise.all([pending, duplicate]);
    });
    assert.deepEqual(
        api.data.conversations[0].messages.map((m) => m.text),
        ["edited live", "new live"],
    );
    assert.equal(api.data.conversations[0].historyLoaded, true);
    assert.equal(api.data.conversations[0].nextCursor, "older");
});
