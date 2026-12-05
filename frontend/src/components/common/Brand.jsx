import { MessageCircle } from "lucide-react";
import React from "react";
export default function Brand({ light = false }) {
    return (
        <div className={`brand ${light ? "light" : ""}`}>
            <span className="brand-symbol">
                <MessageCircle size={25} strokeWidth={2.2} />
                <i />
            </span>
            <span>
                PTIT<span className="brand-chat">Chat</span>
                <small>KẾT NỐI KHÔNG KHOẢNG CÁCH</small>
            </span>
        </div>
    );
}
