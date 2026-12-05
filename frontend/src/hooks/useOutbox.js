import { useRef, useEffect } from "react";
import { emitAck } from "../services/socket.js";
import { toMessage, mergeMessages } from "../services/chat.js";
export default function useOutbox({ userId, socket, receive, setData, notifyRef, conversationCount }) {
    const busy = useRef(false),
        flushRef = useRef(null);
    const outboxKey = "ptitchat-outbox:" + userId;
    function readOutbox() {
        try {
            return JSON.parse(sessionStorage.getItem(outboxKey)) || [];
        } catch {
            return [];
        }
    }
    function storeOutbox(items) {
        sessionStorage.setItem(outboxKey, JSON.stringify(items));
    }
    async function flush() {
        if (busy.current || !socket.current?.connected) return;
        busy.current = true;
        const sendingSocket = socket.current,
            sendingSocketId = sendingSocket.id;
        try {
            while (sendingSocket === socket.current && sendingSocket.connected && readOutbox().length) {
                const payload = readOutbox()[0];
                try {
                    const message = await emitAck(sendingSocket, "message:send", payload);
                    receive(message);
                    storeOutbox(readOutbox().filter((item) => item.clientTempId !== payload.clientTempId));
                } catch (error) {
                    if (![400, 403, 404].includes(error.status)) throw error;
                    storeOutbox(readOutbox().filter((item) => item.clientTempId !== payload.clientTempId));
                    setData((d) => ({
                        ...d,
                        conversations: d.conversations.map((c) => ({
                            ...c,
                            messages: c.messages.filter((m) => !m.pending || m.clientTempId !== payload.clientTempId),
                        })),
                    }));
                    notifyRef.current(error.message);
                }
            }
        } catch (error) {
            notifyRef.current(error.message + " Tin chưa gửi được vẫn được giữ để thử lại.");
        } finally {
            busy.current = false;
            if (socket.current?.connected && socket.current.id !== sendingSocketId) flushRef.current();
        }
    }
    flushRef.current = flush;
    function sendMessage(payload) {
        const item = {
            ...payload,
            clientTempId: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
        };
        storeOutbox([...readOutbox(), item]);
        const message = toMessage({
            ...item,
            _id: item.clientTempId,
            sender: userId,
            createdAt: new Date().toISOString(),
            pending: true,
        });
        setData((d) => ({
            ...d,
            conversations: d.conversations.map((c) =>
                c.id === payload.conversationId
                    ? {
                          ...c,
                          messages: mergeMessages(c.messages, [message]),
                      }
                    : c,
            ),
        }));
        flush();
    }
    useEffect(() => {
        if (!userId || !conversationCount) return;
        const queued = readOutbox().map((p) =>
            toMessage({
                ...p,
                _id: p.clientTempId,
                sender: userId,
                createdAt: p.createdAt || new Date().toISOString(),
                pending: true,
            }),
        );
        if (queued.length)
            setData((d) => ({
                ...d,
                conversations: d.conversations.map((c) => ({
                    ...c,
                    messages: mergeMessages(
                        c.messages,
                        queued.filter((m) => m.conversationId === c.id),
                    ),
                })),
            }));
    }, [userId, conversationCount]);
    return {
        flush,
        sendMessage,
    };
}
