import { ShieldCheck, MessageCircle } from "lucide-react";
import React from "react";
import MessageBubble from "./MessageBubble.jsx";
import TypingIndicator from "./TypingIndicator.jsx";
export default function MessageList({
    active,
    bottom,
    download,
    loadHistory,
    loading,
    me,
    messageQuery,
    messages,
    moreSearch,
    notify,
    person,
    retry,
    revokeMessage,
    searchBusy,
    searchCursor,
    selected,
    setEditing,
    setModal,
    setReplying,
    startEdit,
    textInput,
    typing,
}) {
    return (
        <div className="messages" role="log" aria-label="Tin nhắn" aria-live="polite">
            <div className="chat-start">
                {loading && <span role="status">Đang tải tin nhắn...</span>}
                {!messageQuery && active.historyLoaded && active.hasMore && (
                    <button
                        className="load-history"
                        onClick={() => loadHistory(active.id, active.nextCursor).catch((e) => notify(e.message))}
                    >
                        Tải tin nhắn cũ hơn
                    </button>
                )}
                {messageQuery && !!searchCursor && (
                    <button className="load-history" disabled={searchBusy} onClick={moreSearch}>
                        Tải thêm kết quả tìm kiếm
                    </button>
                )}
                <span>
                    <ShieldCheck size={12} /> Cuộc trò chuyện riêng tư của bạn
                </span>
            </div>
            {messages.map((m, index) => {
                const own = m.sender === me.id;
                const previous = messages[index - 1];
                const newDay = !previous || new Date(previous.time).toDateString() !== new Date(m.time).toDateString();
                return (
                    <React.Fragment key={m.id}>
                        {newDay && (
                            <div className="date-divider">
                                <span>
                                    {new Date(m.time).toDateString() === new Date().toDateString()
                                        ? "Hôm nay"
                                        : new Date(m.time).toLocaleDateString("vi-VN", {
                                              day: "numeric",
                                              month: "long",
                                              year: "numeric",
                                          })}
                                </span>
                            </div>
                        )}
                        <MessageBubble
                            active={active}
                            download={download}
                            m={m}
                            me={me}
                            own={own}
                            person={person}
                            retry={retry}
                            revokeMessage={revokeMessage}
                            setEditing={setEditing}
                            setModal={setModal}
                            setReplying={setReplying}
                            startEdit={startEdit}
                            textInput={textInput}
                        />
                    </React.Fragment>
                );
            })}
            {!messages.length && (
                <div className="empty-messages">
                    <MessageCircle size={35} />
                    <h3>{messageQuery ? "Chưa tìm thấy tin nhắn" : "Câu chuyện bắt đầu từ bạn"}</h3>
                    <p>
                        {messageQuery
                            ? "Thử tìm với một từ khóa khác nhé."
                            : "Gửi một lời chào để bắt đầu cuộc trò chuyện 👋"}
                    </p>
                </div>
            )}
            {typing.some((t) => t.conversationId === selected && t.userId !== me.id) && (
                <TypingIndicator me={me} person={person} selected={selected} typing={typing} />
            )}
            <div ref={bottom} />
        </div>
    );
}
