import React, { useRef, useEffect } from "react";
import IconButton from "./IconButton.jsx";
import { X, ArrowLeft } from "lucide-react";
export default function Modal({ title, children, onClose, wide = false, onBack }) {
    const ref = useRef();
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const before = document.activeElement;
        const el = ref.current;
        const nodes = () => el?.querySelectorAll("button,input,textarea,select,a[href]");
        nodes()?.[0]?.focus();
        function key(e) {
            if (e.key === "Escape") closeRef.current();
            if (e.key === "Tab") {
                const items = [...(nodes() || [])].filter((n) => !n.disabled);
                const first = items[0],
                    last = items.at(-1);
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last?.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first?.focus();
                }
            }
        }
        document.addEventListener("keydown", key);
        return () => {
            document.removeEventListener("keydown", key);
            before?.focus();
        };
    }, [title]);
    return (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <section
                ref={ref}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className={`modal ${wide ? "wide" : ""}`}
            >
                <div className="modal-title">
                    {onBack && <button type="button" className="modal-back" aria-label="Quay lại danh sách thành viên" onClick={onBack}><ArrowLeft size={18}/>Quay lại</button>}
                    <h2>{title}</h2>
                    <IconButton label="Đóng" onClick={onClose}>
                        <X size={21} />
                    </IconButton>
                </div>
                {children}
            </section>
        </div>
    );
}
