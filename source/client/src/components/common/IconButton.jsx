import React from "react";
export default function IconButton({ children, label, onClick, className = "", ...props }) {
    return (
        <button className={`icon-btn ${className}`} title={label} aria-label={label} onClick={onClick} {...props}>
            {children}
        </button>
    );
}
