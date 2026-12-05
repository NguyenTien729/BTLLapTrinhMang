import { X, Paperclip, Image as ImageIcon, Smile, LoaderCircle, Send, ShieldCheck } from "lucide-react";
import AttachmentPreview from "./AttachmentPreview.jsx";
import IconButton from "../common/IconButton.jsx";
import React from "react";
export default function MessageInput({
    active,
    cancelCompose,
    changeDraft,
    connected,
    draft,
    editing,
    emoji,
    fileInput,
    imageInput,
    other,
    pending,
    replying,
    send,
    sending,
    server,
    setDraft,
    setEmoji,
    setPending,
    textInput,
}) {
    return (
        <form className="composer-area" onSubmit={send}>
            {(replying || editing) && (
                <div className="compose-reference">
                    <span>
                        {editing ? "Sửa tin nhắn: " : "Trả lời: "}
                        {(editing || replying).text || "Tệp đính kèm"}
                    </span>
                    <button type="button" aria-label="Hủy sửa hoặc trả lời" onClick={cancelCompose}>
                        <X size={16} />
                    </button>
                </div>
            )}
            {pending && <AttachmentPreview pending={pending} setPending={setPending} />}
            <div className="composer">
                <div className="composer-tools">
                    <IconButton type="button" label="Đính kèm tệp" onClick={() => fileInput.current.click()}>
                        <Paperclip size={20} />
                    </IconButton>
                    <IconButton type="button" label="Gửi ảnh và video" onClick={() => imageInput.current.click()}>
                        <ImageIcon size={20} />
                    </IconButton>
                </div>
                <textarea
                    ref={textInput}
                    aria-label="Nội dung tin nhắn"
                    placeholder={`Nhắn tin ${active.type === "group" ? "cho nhóm" : "cho " + other(active).name.split(" ").at(-1)}...`}
                    value={draft}
                    rows={1}
                    maxLength={4000}
                    onChange={(e) => changeDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            send();
                        }
                    }}
                />
                <div className="emoji-container">
                    <IconButton type="button" label="Chọn biểu tượng cảm xúc" onClick={() => setEmoji(!emoji)}>
                        <Smile size={21} />
                    </IconButton>
                    {emoji && (
                        <div className="emoji-picker">
                            {[
                                "😊",
                                "❤️",
                                "👍",
                                "🎉",
                                "😂",
                                "✨",
                                "🙌",
                                "🔥",
                                "👋",
                                "🚀",
                                "💯",
                                "🎓",
                                "🥰",
                                "😎",
                                "✅",
                                "🤔",
                            ].map((s) => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => {
                                        setDraft((d) => d + s);
                                        setEmoji(false);
                                        textInput.current?.focus();
                                    }}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <button
                    className="send-button"
                    type="submit"
                    title="Gửi tin nhắn"
                    aria-label="Gửi tin nhắn"
                    disabled={sending || (!draft.trim() && !pending)}
                >
                    {sending ? <LoaderCircle className="spin" size={18} /> : <Send size={19} />}
                </button>
            </div>
            <div className="composer-footer">
                <span>
                    <ShieldCheck size={12} />
                    {server
                        ? connected
                            ? "Đã kết nối Socket.IO"
                            : "Đang kết nối lại máy chủ..."
                        : "Không gian trò chuyện dành cho sinh viên PTIT"}
                </span>
                <span>
                    <b>Enter</b> để gửi · <b>Shift + Enter</b> để xuống dòng
                </span>
            </div>
        </form>
    );
}
