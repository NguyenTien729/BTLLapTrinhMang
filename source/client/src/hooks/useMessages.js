import { useCallback, useRef } from "react";
import { request } from "../services/api.js";
import { toMessage, mergeMessages } from "../services/chat.js";
export default function useMessages({ session, setData, sessionTokenRef, upsertPerson }) {
    const historyRequests = useRef(new Map());
    const loadHistory = useCallback(
        async (conversationId, before = null) => {
            const token = session?.token,
                key = token + ":" + conversationId + ":" + (before || "latest");
            if (historyRequests.current.has(key)) return historyRequests.current.get(key);
            const task = (async () => {
                const { data: history } = await request(
                    "/messages/" +
                        conversationId +
                        "?limit=30" +
                        (before ? "&before=" + encodeURIComponent(before) : ""),
                    {
                        token,
                    },
                );
                if (sessionTokenRef.current !== token) return;
                for (const m of history.messages) if (typeof m.sender === "object") upsertPerson(m.sender);
                setData((d) => ({
                    ...d,
                    conversations: d.conversations.map((c) =>
                        c.id === conversationId
                            ? {
                                  ...c,
                                  messages: mergeMessages(c.messages, history.messages.map(toMessage)),
                                  historyLoaded: true,
                                  ...(before || !c.historyLoaded
                                      ? {
                                            hasMore: history.hasMore,
                                            nextCursor: history.nextCursor,
                                        }
                                      : {}),
                                  syncedAt: c.syncedAt || history.syncedAt,
                              }
                            : c,
                    ),
                }));
            })();
            historyRequests.current.set(key, task);
            try {
                return await task;
            } finally {
                historyRequests.current.delete(key);
            }
        },
        [upsertPerson, session?.token],
    );
    const syncConversation = useCallback(
        async (conversation) => {
            const token = session?.token;
            if (!conversation.syncedAt) return;
            let after = null,
                until = null;
            const since = new Date(new Date(conversation.syncedAt).getTime() - 1000).toISOString();
            do {
                const params = new URLSearchParams({
                    since,
                    limit: "100",
                    ...(after
                        ? {
                              after,
                              until,
                          }
                        : {}),
                });
                const { data: changes } = await request("/messages/" + conversation.id + "?" + params, {
                    token,
                });
                if (sessionTokenRef.current !== token) return;
                for (const m of changes.messages) if (typeof m.sender === "object") upsertPerson(m.sender);
                setData((d) => ({
                    ...d,
                    conversations: d.conversations.map((c) =>
                        c.id === conversation.id
                            ? {
                                  ...c,
                                  messages: mergeMessages(c.messages, changes.messages.map(toMessage)),
                                  ...(!changes.hasMore
                                      ? {
                                            syncedAt:
                                                c.syncedAt && c.syncedAt > changes.syncedAt
                                                    ? c.syncedAt
                                                    : changes.syncedAt,
                                        }
                                      : {}),
                              }
                            : c,
                    ),
                }));
                until = changes.syncedAt;
                after = changes.nextCursor;
            } while (after);
        },
        [session?.token, upsertPerson],
    );
    return {
        loadHistory,
        syncConversation,
    };
}
