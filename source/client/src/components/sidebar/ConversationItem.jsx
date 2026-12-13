import Avatar from "../common/Avatar.jsx";
import { timeText } from "../../utils/data.js";
import { Pin } from "lucide-react";
import React from "react";
export default function ConversationItem({ c, me, openConversation, other, selected, title }) {
    return (
        <button
            className={`conversation-item ${c.id === selected ? "selected" : ""}`}
            onClick={() => openConversation(c)}
        >
            <Avatar
                person={c.type === "direct" ? other(c) : null}
                group={c.type === "group" ? c : null}
                online={c.type === "direct"}
            />
            <span className="conversation-text">
                <span className="conversation-name">
                    <b>
                        {title(c)}
                        {c.emoji && <em>{c.emoji}</em>}
                    </b>
                    <time>{c.messages.length ? timeText(c.messages.at(-1).time) : "Mới"}</time>
                </span>
                <span className="conversation-preview">
                    <span>
                        {c.messages.at(-1)?.sender === me.id ? "Bạn: " : ""}
                        {c.messages.at(-1)?.text || c.messages.at(-1)?.file?.name || "Bắt đầu cuộc trò chuyện"}
                    </span>
                    {c.unread > 0 ? <b className="unread-badge">{c.unread}</b> : c.pinned ? <Pin size={12} /> : null}
                </span>
            </span>
        </button>
    );
}
