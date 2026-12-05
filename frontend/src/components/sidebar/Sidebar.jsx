import Brand from "../common/Brand.jsx";
import IconButton from "../common/IconButton.jsx";
import { Plus, Search, X, MessageCircle, Pin, Users, MoreHorizontal } from "lucide-react";
import { normalize } from "../../utils/data.js";
import Avatar from "../common/Avatar.jsx";
import React from "react";
import ConversationItem from "./ConversationItem.jsx";
import FriendshipPanel from './FriendshipPanel.jsx';
export default function Sidebar({
    onPerson,
    connected,
    conversations,
    createConversation,
    data,
    me,
    nav,
    onlinePeople,
    openConversation,
    openModal,
    other,
    query,
    selected,
    server,
    setQuery,
    setTab,
    tab,
    title,
    visible,
}) {
    return (
        <aside className="conversation-panel">
            <header className="sidebar-brand">
                <Brand />
                <span className="beta">BETA</span>
            </header>
            <div className="conversations-heading">
                <div>
                    <span className="section-eyebrow">KHÔNG GIAN CỦA BẠN</span>
                    <h1>
                        {nav === "contacts" ? "Danh bạ" : nav === "groups" ? "Nhóm của tôi" : "Tin nhắn"}
                        <span>{nav === "contacts" ? data.people.length - 1 : conversations.length}</span>
                    </h1>
                </div>
                <IconButton
                    className="new-chat"
                    label={nav === "groups" ? "Tạo nhóm" : "Cuộc trò chuyện mới"}
                    onClick={() => openModal(nav === "groups" ? "group" : "new")}
                >
                    <Plus size={21} />
                </IconButton>
            </div>
            <div className="sidebar-search">
                <Search size={17} />
                <input
                    aria-label="Tìm kiếm cuộc trò chuyện"
                    placeholder={nav === "contacts" ? "Tìm kiếm bạn bè..." : "Tìm kiếm cuộc trò chuyện..."}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                    <IconButton label="Xóa tìm kiếm" onClick={() => setQuery("")}>
                        <X size={14} />
                    </IconButton>
                )}
            </div>
            {nav === "contacts" ? (
                <div className="contact-list">
                    <FriendshipPanel onPerson={onPerson}/>
                    {data.people
                        .filter(
                            (p) =>
                                p.id !== me.id &&
                                normalize(p.name + " " + p.username + " " + (p.email || "")).includes(normalize(query)),
                        )
                        .map((p) => (
                            <button
                                className="contact-row"
                                key={p.id}
                                onClick={() => createConversation("direct", [p.id])}
                            >
                                <Avatar person={p} online />
                                <span>
                                    <b>{p.name}</b>
                                    <small>
                                        @{p.username} · {p.online ? "Online" : "Offline"}
                                    </small>
                                </span>
                                <MessageCircle size={18} />
                            </button>
                        ))}
                </div>
            ) : (
                <>
                    <div className="conversation-tabs">
                        {[
                            ["all", "Tất cả"],
                            ["unread", "Chưa đọc"],
                            ["groups", "Nhóm"],
                            ["strangers", "Người lạ"],
                        ].map(([key, label]) => (
                            <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>
                                {label}
                                {key === "unread" && <span>{conversations.filter((c) => !c.isStranger && c.unread > 0).length}</span>}
                                {key === 'strangers' && <span>{conversations.filter(c => c.isStranger).reduce((n,c) => n + (c.unread || 0), 0)}</span>}
                            </button>
                        ))}
                    </div>
                    <div className="conversation-scroll">
                        {visible.some((c) => c.pinned) && (
                            <div className="list-label">
                                <Pin size={12} /> ĐÃ GHIM
                            </div>
                        )}
                        {[...visible.filter((c) => c.pinned), ...visible.filter((c) => !c.pinned)].map((c, i) => (
                            <React.Fragment key={c.id}>
                                {!c.pinned && (i === 0 || visible.filter((x) => x.pinned).length === i) && (
                                    <div className="list-label">CUỘC TRÒ CHUYỆN</div>
                                )}
                                <ConversationItem
                                    c={c}
                                    me={me}
                                    openConversation={openConversation}
                                    other={other}
                                    selected={selected}
                                    title={title}
                                />
                            </React.Fragment>
                        ))}
                        {!visible.length && (
                            <div className="empty-small">
                                <Search size={28} />
                                <p>
                                    {tab === "unread"
                                        ? "Bạn đã đọc tất cả tin nhắn!"
                                        : "Không tìm thấy cuộc trò chuyện"}
                                </p>
                                <button onClick={() => openModal("new")}>Bắt đầu trò chuyện mới</button>
                            </div>
                        )}
                    </div>
                </>
            )}
            <div className="online-section">
                <div className="online-title">
                    <span>
                        <i /> ĐANG HOẠT ĐỘNG
                    </span>
                    <span>{onlinePeople.length}</span>
                </div>
                <div className="online-avatars">
                    {onlinePeople.slice(0, 5).map((p) => (
                        <button key={p.id} onClick={() => createConversation("direct", [p.id])} title={p.name}>
                            <Avatar person={p} online size="small" />
                            <span>{p.name.split(" ").at(-1)}</span>
                        </button>
                    ))}
                </div>
            </div>
            <button className="create-group" onClick={() => openModal("group")}>
                <span>
                    <Users size={19} />
                </span>
                <div>
                    <b>Cùng nhau kết nối</b>
                    <small>Tạo nhóm, chia sẻ nhiều hơn</small>
                </div>
                <Plus size={18} />
            </button>
            <button className="sidebar-user" onClick={() => openModal("profile")}>
                <Avatar
                    person={{
                        ...me,
                        online: server ? connected : true,
                    }}
                    size="small"
                    online
                />
                <span>
                    <b>{me.name}</b>
                    <small>
                        <i />
                        {server ? (connected ? "Đã kết nối" : "Đang kết nối...") : "Chế độ trải nghiệm"}
                    </small>
                </span>
                <MoreHorizontal size={20} />
            </button>
        </aside>
    );
}
