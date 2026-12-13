import React from "react";
import { Globe, ArrowUpRight } from "lucide-react";
import { messageParts } from "../../services/links.js";
export default function MessageText({ text, recalled = false }) {
    if (recalled) return <p>{text}</p>;
    const parts = messageParts(text);
    const links = [...new Map(parts.filter((p) => p.href).map((p) => [p.href, p])).values()].slice(0, 3);
    return (
        <>
            <p>
                {parts.map((part, index) =>
                    part.href ? (
                        <a
                            className="message-link"
                            href={part.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            key={index}
                        >
                            {part.text}
                        </a>
                    ) : (
                        <React.Fragment key={index}>{part.text}</React.Fragment>
                    ),
                )}
            </p>
            {links.map((link) => (
                <a
                    className="message-link-card"
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    key={link.href}
                    aria-label={"Mở liên kết " + link.hostname}
                >
                    <span className="link-card-icon">
                        <Globe size={24} />
                    </span>
                    <span className="link-card-text">
                        <b>{link.hostname}</b>
                        <small>{link.text}</small>
                    </span>
                    <ArrowUpRight size={18} />
                </a>
            ))}
        </>
    );
}
