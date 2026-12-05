import React from "react";
export default function TypingIndicator({ me, person, selected, typing }) {
    return (
        <div className="typing-indicator">
            {typing
                .filter((t) => t.conversationId === selected && t.userId !== me.id)
                .map((t) => person(t.userId).name.split(" ").at(-1))
                .join(", ")}{" "}
            đang nhập<span>•••</span>
        </div>
    );
}
