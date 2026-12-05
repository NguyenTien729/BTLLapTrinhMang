export const idOf = (value) => String(value?._id || value?.id || value || "");
export const toUser = (user) => ({
    ...user,
    id: idOf(user),
    name: user.displayName || user.username,
    online: !!user.isOnline,
});
export const toMessage = (message) => ({
    ...message,
    id: idOf(message),
    sender: idOf(message.sender),
    time: message.createdAt || message.time,
    files: (message.attachments || []).map((file) => ({
        ...file,
        name: file.fileName,
        type: file.mimeType,
        size: file.fileSize,
        data: file.url,
    })),
    file: message.attachments?.[0]
        ? {
              ...message.attachments[0],
              name: message.attachments[0].fileName,
              type: message.attachments[0].mimeType,
              size: message.attachments[0].fileSize,
              data: message.attachments[0].url,
          }
        : null,
    replyTo: message.replyTo
        ? {
              ...message.replyTo,
              id: idOf(message.replyTo),
              text: message.replyTo.isRecall ? "Tin nhắn đã bị thu hồi" : message.replyTo.text,
          }
        : null,
});
export const toConversation = (conversation, previous) => ({
    ...conversation,
    isStranger: previous?.isStranger === false ? false : !!conversation.isStranger,
    id: idOf(conversation),
    members: conversation.members.map(idOf),
    admin: idOf(conversation.admin),
    messages: mergeMessages(
        previous?.messages || [],
        conversation.lastMessage ? [toMessage(conversation.lastMessage)] : [],
    ),
    historyLoaded: previous?.historyLoaded || false,
    hasMore: previous?.hasMore || false,
    nextCursor: previous?.nextCursor || null,
    syncedAt: previous?.syncedAt || null,
    unread: conversation.unread ?? previous?.unread ?? 0,
});
export function mergeMessages(current, incoming) {
    const messages = new Map(current.map((message) => [message.id, message]));
    for (const message of incoming) {
        if (
            message.pending &&
            [...messages.values()].some(
                (old) => !old.pending && old.sender === message.sender && old.clientTempId === message.clientTempId,
            )
        )
            continue;
        if (message.clientTempId)
            for (const [id, old] of messages) {
                if (old.pending && old.sender === message.sender && old.clientTempId === message.clientTempId)
                    messages.delete(id);
            }
        const old = messages.get(message.id);
        if (old && !old.pending && !message.pending) {
            const version = (item) => new Date(item.updatedAt || item.editedAt || item.time).getTime();
            const stale =
                version(old) > version(message) ||
                (old.isRecall && !message.isRecall) ||
                (version(old) === version(message) &&
                    (old.editHistory?.length || 0) > (message.editHistory?.length || 0));
            const readBy = [
                ...new Map([...(old.readBy || []), ...(message.readBy || [])].map((r) => [idOf(r.user), r])).values(),
            ];
            messages.set(message.id, { ...(stale ? old : message), readBy });
        } else messages.set(message.id, message);
    }
    return [...messages.values()]
        .map((message) =>
            messages.get(message.replyTo?.id)?.isRecall
                ? { ...message, replyTo: { ...message.replyTo, isRecall: true, text: "Tin nhắn đã bị thu hồi" } }
                : message,
        )
        .sort((a, b) => new Date(a.time) - new Date(b.time) || a.id.localeCompare(b.id));
}
