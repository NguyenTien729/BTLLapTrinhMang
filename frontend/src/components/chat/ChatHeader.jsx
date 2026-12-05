import IconButton from "../common/IconButton.jsx";
import { ArrowLeft, ChevronDown, Search, Info } from "lucide-react";
import Avatar from "../common/Avatar.jsx";
import React from "react";
import FriendButton from '../common/FriendButton.jsx';
export default function ChatHeader({
    active,
    activeMembers,
    chatSearch,
    onlineLabel,
    other,
    right,
    setChatSearch,
    setMessageQuery,
    setMobileChat,
    setRight,
    title,
}) {
    return (
        <header className="chat-header">
            <IconButton label="Quay lại danh sách" className="mobile-back" onClick={() => setMobileChat(false)}>
                <ArrowLeft size={21} />
            </IconButton>
            <Avatar
                person={active.type === "direct" ? other(active) : null}
                group={active.type === "group" ? active : null}
                online={active.type === "direct"}
            />
            <div className="chat-header-title">
                <h2>
                    {title(active)} {active.emoji}
                    <ChevronDown size={16} onClick={() => setRight(!right)} />
                </h2>
                <p>
                    {active.type === "group" ? (
                        <>
                            <span className="status-dot" />
                            {active.members.length} thành viên<span className="dot-separator">·</span>
                            {activeMembers.filter((p) => p.online).length} đang hoạt động
                        </>
                    ) : (
                        <>
                            <span className={`status-dot ${other(active).online ? "" : "offline"}`} />
                            {other(active).online ? onlineLabel : "Offline"}
                        </>
                    )}
                </p>
            </div>
            <div className="chat-header-actions">
                {active.type === 'direct' && <FriendButton personId={other(active).id} allowUnfriend={false}/>}
                <IconButton
                    label="Tìm trong cuộc trò chuyện"
                    className={chatSearch ? "tinted" : ""}
                    onClick={() => {
                        setChatSearch(!chatSearch);
                        setMessageQuery("");
                    }}
                >
                    <Search size={21} />
                </IconButton>
                <span className="header-divider" />
                <IconButton
                    label={right ? "Ẩn thông tin cuộc trò chuyện" : "Thông tin cuộc trò chuyện"}
                    className={right ? "tinted" : ""}
                    onClick={() => setRight(!right)}
                >
                    <Info size={21} />
                </IconButton>
            </div>
        </header>
    );
}
