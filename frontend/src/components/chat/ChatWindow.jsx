import { MessageCircle, Plus, Search, X, Pin, ChevronRight } from "lucide-react";
import IconButton from "../common/IconButton.jsx";
import React from "react";
export default function ChatWindow({
    active,
    attach,
    chatSearch,
    fileInput,
    imageInput,
    messageQuery,
    messages,
    openModal,
    searchMode,
    setChatSearch,
    setMessageQuery,
    setSearchMode,
    header,
    messageList,
    messageInput,
}) {
    return (
        <main className="chat-panel">
            {!active ? (
                <div className="welcome-chat">
                    <span className="welcome-icon">
                        <MessageCircle size={38} />
                    </span>
                    <span className="section-eyebrow">PTITCHAT · KẾT NỐI KHÔNG KHOẢNG CÁCH</span>
                    <h2>Một lời chào, một kết nối mới.</h2>
                    <p>
                        Chọn một cuộc trò chuyện hoặc tìm bạn bè
                        <br />
                        để bắt đầu chia sẻ những điều thú vị.
                    </p>
                    <button className="primary" onClick={() => openModal("new")}>
                        <Plus size={18} />
                        Bắt đầu trò chuyện
                    </button>
                </div>
            ) : (
                <>
                    {header}
                    {active.isStranger && <div className="stranger-notice" role="note">Người này chưa có trong danh sách bạn bè. Trả lời để chấp nhận cuộc trò chuyện.</div>}
                    {chatSearch && (
                        <div className="message-search">
                            <Search size={18} />
                            <input
                                autoFocus
                                placeholder="Tìm nội dung tin nhắn hoặc tên tệp..."
                                aria-label="Tìm tin nhắn"
                                value={messageQuery}
                                onChange={(e) => setMessageQuery(e.target.value)}
                            />
                            <select
                                aria-label="Chế độ tìm kiếm"
                                value={searchMode}
                                onChange={(e) => setSearchMode(e.target.value)}
                            >
                                <option value="text">Theo từ</option>
                                <option value="substring">Chuỗi con</option>
                            </select>
                            <small>{messages.length} kết quả</small>
                            <IconButton
                                label="Đóng tìm kiếm tin nhắn"
                                onClick={() => {
                                    setChatSearch(false);
                                    setMessageQuery("");
                                }}
                            >
                                <X size={18} />
                            </IconButton>
                        </div>
                    )}
                    <div className="pinned-note">
                        <span>
                            <Pin size={15} />
                        </span>
                        <p>
                            <b>Một nhóm nhỏ, những ý tưởng lớn</b>
                            <span> Cùng chia sẻ và giữ kết nối mỗi ngày nhé! ✨</span>
                        </p>
                        <ChevronRight size={16} />
                    </div>
                    {messageList}
                    {messageInput}
                </>
            )}
            <input hidden type="file" ref={fileInput} onChange={attach} />
            <input
                hidden
                type="file"
                accept="image/*,video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogv,.mov"
                ref={imageInput}
                onChange={attach}
            />
        </main>
    );
}
