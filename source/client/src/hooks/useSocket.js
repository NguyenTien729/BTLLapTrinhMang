import { useEffect, useState } from "react";
import { createSocket, emitAck } from "../services/socket.js";
import { expireSession } from "../services/api.js";
import { idOf } from "../services/chat.js";
export default function useSocket({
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
}) {
    const [connected, setConnected] = useState(false),
        [typing, setTyping] = useState([]);
    useEffect(() => {
        if (!session) {
            setData({
                people: [],
                conversations: [],
            });
            return;
        }
        dataRef.current = {
            people: [],
            conversations: [],
        };
        setData(dataRef.current);
        onlineRef.current = null;
        earlyMessages.current = [];
        let active = true;
        const s = createSocket(session.token);
        socket.current = s;
        const notified = new Set(),
            typingTimers = new Map();
        s.on("connect", async () => {
            setConnected(true);
            setLoading(true);
            try {
                await refresh();
                if (!active) return;
                if (selectedRef.current)
                    await emitAck(s, "conversation:join", {
                        conversationId: selectedRef.current,
                    });
                await flush();
            } catch (e) {
                if (active) notifyRef.current(e.message);
            } finally {
                if (active) setLoading(false);
            }
        });
        s.on("disconnect", () => {
            setConnected(false);
            setTyping([]);
        });
        s.on("connect_error", (error) => {
            setConnected(false);
            if (/token|tài khoản/i.test(error.message)) expireSession();
        });
        s.on("auth:expired", expireSession);
        for (const event of ["message:new", "message:edited", "message:revoked"])
            s.on(event, (raw) => {
                receive(raw);
                if (event === "message:revoked")
                    setData((d) => ({
                        ...d,
                        conversations: d.conversations.map((c) => ({
                            ...c,
                            messages: c.messages.map((m) =>
                                m.replyTo?.id === idOf(raw)
                                    ? {
                                          ...m,
                                          replyTo: {
                                              ...m.replyTo,
                                              text: "Tin nhắn đã bị thu hồi",
                                              isRecall: true,
                                          },
                                      }
                                    : m,
                            ),
                        })),
                    }));
            });
        s.on("notification:new", ({ conversationId, message, isStranger }) => {
            if (notified.has(idOf(message))) return;
            notified.add(idOf(message));
            if (notified.size > 500) notified.delete(notified.values().next().value);
            if (
                (selectedRef.current !== conversationId || document.hidden) &&
                !mutedRef.current.includes(conversationId)
            )
                notifyRef.current(
                    (message.sender?.displayName || message.sender?.username || "Bạn bè") +
                        ": " +
                        (message.isRecall ? "Tin nhắn đã thu hồi" : message.text || "Đã gửi tệp đính kèm"),
                    {conversationId, isStranger},
                );
            if (!dataRef.current.conversations.some((c) => c.id === conversationId))
                refresh().catch((e) => notifyRef.current(e.message));
        });
        s.on("conversation:updated", upsertConversation);
        s.on('conversation:inbox', ({conversationId, acceptedMembers, isStranger}) => setData(d => ({...d, conversations: d.conversations.map(c => c.id === conversationId ? {...c, acceptedMembers, isStranger: c.isStranger === false ? false : isStranger} : c)})));
        s.on("conversation:removed", ({ conversationId }) =>
            setData((d) => ({
                ...d,
                conversations: d.conversations.filter((c) => c.id !== conversationId),
            })),
        );
        s.on("profile:updated", upsertPerson);
        s.on("user:new", upsertPerson);
        bindPresence(s);
        s.on("message:seen", ({ conversationId, userId: reader, seenAt, messageIds = [] }) =>
            setData((d) => ({
                ...d,
                conversations: d.conversations.map((c) =>
                    c.id !== conversationId
                        ? c
                        : {
                              ...c,
                              unread: reader === userId ? Math.max(0, c.unread - messageIds.length) : c.unread,
                              messages: c.messages.map((m) =>
                                  messageIds.includes(m.id) && !m.readBy?.some((r) => idOf(r.user) === reader)
                                      ? {
                                            ...m,
                                            readBy: [
                                                ...(m.readBy || []),
                                                {
                                                    user: reader,
                                                    readAt: seenAt,
                                                },
                                            ],
                                        }
                                      : m,
                              ),
                          },
                ),
            })),
        );
        s.on("typing:start", (value) => {
            clearTimeout(typingTimers.get(value.userId));
            setTyping((old) => [...old.filter((t) => t.userId !== value.userId), value]);
            typingTimers.set(
                value.userId,
                setTimeout(() => setTyping((old) => old.filter((t) => t.userId !== value.userId)), 4000),
            );
        });
        s.on("typing:stop", (value) => setTyping((old) => old.filter((t) => t.userId !== value.userId)));
        s.connect();
        return () => {
            active = false;
            s.disconnect();
            socket.current = null;
            setConnected(false);
            for (const timer of typingTimers.values()) clearTimeout(timer);
        };
    }, [session?.token]);
    return {
        connected,
        typing,
    };
}
