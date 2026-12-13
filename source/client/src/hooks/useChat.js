import useMessages from "./useMessages.js";
import useOutbox from "./useOutbox.js";
import usePresence from "./usePresence.js";
import useSocket from "./useSocket.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { request } from "../services/api.js";
import { emitAck } from "../services/socket.js";
import { idOf, toUser, toMessage, toConversation, mergeMessages } from "../services/chat.js";
export default function useChat(session, selected, notify, muted) {
    const [data, setData] = useState({
            people: [],
            conversations: [],
        }),
        [loading, setLoading] = useState(false);
    const socket = useRef(null),
        selectedRef = useRef(selected),
        notifyRef = useRef(notify),
        mutedRef = useRef(muted),
        dataRef = useRef(data);
    const sessionTokenRef = useRef(session?.token);
    const earlyMessages = useRef([]);
    sessionTokenRef.current = session?.token;
    selectedRef.current = selected;
    notifyRef.current = notify;
    mutedRef.current = muted;
    dataRef.current = data;
    const userId = session?.user.id;
    const { onlineRef, upsertPerson, bindPresence } = usePresence(setData);
    const receive = useCallback(
        (raw) => {
            const message = toMessage(raw),
                conversationId = idOf(raw.conversationId);
            if (!dataRef.current.conversations.some((c) => c.id === conversationId)) earlyMessages.current.push(raw);
            if (typeof raw.sender === "object") upsertPerson(raw.sender);
            setData((d) => ({
                ...d,
                conversations: d.conversations
                    .map((c) => {
                        if (c.id !== conversationId) return c;
                        const known = c.messages.some(
                            (m) => m.id === message.id || (m.clientTempId && m.clientTempId === message.clientTempId),
                        );
                        return {
                            ...c,
                            messages: mergeMessages(c.messages, [message]),
                            unread:
                                c.unread +
                                (!known &&
                                message.sender !== userId &&
                                (selectedRef.current !== c.id || document.hidden)
                                    ? 1
                                    : 0),
                        };
                    })
                    .sort(
                        (a, b) =>
                            new Date(b.messages.at(-1)?.time || b.createdAt) -
                            new Date(a.messages.at(-1)?.time || a.createdAt),
                    ),
            }));
        },
        [userId, upsertPerson],
    );
    const { loadHistory, syncConversation } = useMessages({
        session,
        setData,
        sessionTokenRef,
        upsertPerson,
    });
    const { flush, sendMessage } = useOutbox({
        userId,
        socket,
        receive,
        setData,
        notifyRef,
        conversationCount: data.conversations.length,
    });
    const refresh = useCallback(async () => {
        const token = session?.token,
            cached = dataRef.current.conversations;
        const [users, conversations] = await Promise.all([
            request("/users", {
                token,
            }),
            request("/conversations", {
                token,
            }),
        ]);
        if (sessionTokenRef.current !== token) return;
        const buffered = earlyMessages.current;
        earlyMessages.current = [];
        const cachedIds = new Set(cached.map((c) => c.id)),
            serverIds = new Set(conversations.data.map(idOf));
        setData((d) => ({
            people: [
                ...new Map(
                    [...d.people, ...users.data.map(toUser), session.user].map((p) => [
                        p.id,
                        onlineRef.current
                            ? {
                                  ...p,
                                  online: onlineRef.current.has(p.id),
                              }
                            : p,
                    ]),
                ).values(),
            ],
            conversations: [
                ...conversations.data.map((raw) => {
                    const c = toConversation(
                        raw,
                        d.conversations.find((old) => old.id === idOf(raw)),
                    );
                    return {
                        ...c,
                        messages: mergeMessages(
                            c.messages,
                            buffered.filter((m) => idOf(m.conversationId) === c.id).map(toMessage),
                        ),
                    };
                }),
                ...d.conversations.filter((c) => !cachedIds.has(c.id) && !serverIds.has(c.id)),
            ],
        }));
        for (const c of cached) if (conversations.data.some((raw) => idOf(raw) === c.id)) await syncConversation(c);
        if (selectedRef.current && conversations.data.some((c) => idOf(c) === selectedRef.current))
            await loadHistory(selectedRef.current);
    }, [session?.token, loadHistory, syncConversation]);
    const upsertConversation = useCallback(
        (raw) => {
            for (const member of raw.members) if (typeof member === "object") upsertPerson(member);
            setData((d) => {
                const previous = d.conversations.find((c) => c.id === idOf(raw)),
                    conversation = toConversation(raw, previous);
                return {
                    ...d,
                    conversations: previous
                        ? d.conversations.map((c) => (c.id === conversation.id ? conversation : c))
                        : [conversation, ...d.conversations],
                };
            });
        },
        [upsertPerson],
    );
    const { connected, typing } = useSocket({
        session,
        socket,
        setData,
        dataRef,
        onlineRef,
        earlyMessages,
        selectedRef,
        notifyRef,
        mutedRef,
        refresh,
        flush,
        receive,
        upsertConversation,
        upsertPerson,
        bindPresence,
        setLoading,
        userId,
    });
    useEffect(() => {
        if (!session || !selected) return;
        let active = true;
        setLoading(true);
        loadHistory(selected)
            .catch((e) => {
                if (active) notifyRef.current(e.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        if (socket.current?.connected)
            emitAck(socket.current, "conversation:join", {
                conversationId: selected,
            }).catch((e) => notifyRef.current(e.message));
        return () => {
            active = false;
            socket.current?.emit("conversation:leave", {
                conversationId: selected,
            });
        };
    }, [selected, session?.token]);
    const activeConversation = data.conversations.find((c) => c.id === selected);
    const unseen = (activeConversation?.historyLoaded ? activeConversation.messages : [])
        .filter((m) => !m.pending && m.sender !== userId && !m.readBy?.some((r) => idOf(r.user) === userId))
        .map((m) => m.id)
        .slice(0, 100)
        .join(",");
    useEffect(() => {
        const seen = () => {
            if (!document.hidden && connected && unseen)
                emitAck(socket.current, "message:seen", {
                    conversationId: selected,
                    messageIds: unseen.split(","),
                }).catch((e) => notifyRef.current(e.message));
        };
        seen();
        document.addEventListener("visibilitychange", seen);
        return () => document.removeEventListener("visibilitychange", seen);
    }, [selected, unseen, connected]);
    return {
        data,
        setData,
        connected,
        typing,
        loading,
        socket,
        sendMessage,
        retry: flush,
        loadHistory,
        upsertPerson,
        upsertConversation,
        receive,
        refresh,
    };
}
