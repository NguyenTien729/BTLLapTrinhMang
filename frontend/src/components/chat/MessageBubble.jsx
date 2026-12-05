import Avatar from "../common/Avatar.jsx";
import MessageText from "./MessageText.jsx";
import VideoAttachment from "./VideoAttachment.jsx";
import FileAttachment from "./FileAttachment.jsx";
import StoredImage from "./StoredImage.jsx";
import PrivateImage from "../common/PrivateImage.jsx";
import { timeText } from "../../utils/data.js";
import { idOf } from "../../services/chat.js";
import { CheckCheck, Check } from "lucide-react";
import React from "react";
export default function MessageBubble({
    active,
    download,
    m,
    me,
    own,
    person,
    retry,
    revokeMessage,
    setEditing,
    setModal,
    setReplying,
    startEdit,
    textInput,
}) {
    return (
        <article className={`message-row ${own ? "own" : ""}`}>
            {!own && <Avatar person={person(m.sender)} size="message-avatar" />}
            <div className="message-content">
                {!own && active.type === "group" && <div className="sender-name">{person(m.sender).name}</div>}
                <div className={`bubble ${m.file ? "has-file" : ""} ${m.isRecall ? "recalled" : ""}`}>
                    {m.replyTo && (
                        <blockquote className="reply-preview">
                            {m.replyTo.isRecall ? "Tin nhắn đã bị thu hồi" : m.replyTo.text || "Tệp đính kèm"}
                        </blockquote>
                    )}
                    {m.text && <MessageText text={m.text} recalled={m.isRecall} />}
                    {m.files
                        ?.slice(1)
                        .map((file) =>
                            file.fileType === "video" || file.type?.startsWith("video/") ? (
                                <VideoAttachment key={file.url} file={file} onDownload={download} />
                            ) : (
                                <FileAttachment key={file.url} file={file} onOpen={download} />
                            ),
                        )}
                    {m.file &&
                        (m.file.fileType === "video" || m.file.type?.startsWith("video/") ? (
                            <VideoAttachment file={m.file} onDownload={download} />
                        ) : m.file.type?.startsWith("image/") ? (
                            <StoredImage
                                className="message-image"
                                file={m.file}
                                onClick={(src) =>
                                    setModal({
                                        type: "image",
                                        src,
                                        name: m.file.name,
                                    })
                                }
                            />
                        ) : (
                            <FileAttachment file={m.file} onOpen={download} />
                        ))}
                    {m.image && (
                        <PrivateImage
                            className="message-image"
                            src={m.image}
                            alt="Khoảnh khắc sân trường, chia sẻ bởi Hoàng Nam"
                            onClick={() =>
                                setModal({
                                    type: "image",
                                    src: m.image,
                                    name: "Khoảnh khắc sân trường",
                                })
                            }
                        />
                    )}
                </div>
                <div className="message-time">
                    {timeText(m.time)}
                    {m.isEdited && <span> · Đã sửa</span>}
                    {own &&
                        (m.pending ? (
                            <span> · Chờ gửi</span>
                        ) : m.readBy?.some((r) => idOf(r.user) !== me.id) ? (
                            <span title="Đã xem">
                                <CheckCheck size={14} /> Đã xem
                            </span>
                        ) : (
                            <span title="Đã gửi">
                                <Check size={14} /> Đã gửi
                            </span>
                        ))}
                </div>
                {!m.isRecall && !m.pending && (
                    <div className="message-actions">
                        {m.isEdited && (
                            <button
                                onClick={() =>
                                    setModal({
                                        type: "editHistory",
                                        messageId: m.id,
                                    })
                                }
                            >
                                Lịch sử chỉnh sửa
                            </button>
                        )}
                        <button
                            onClick={() => {
                                setReplying(m);
                                setEditing(null);
                                textInput.current?.focus();
                            }}
                        >
                            Trả lời
                        </button>
                        {own && (
                            <>
                                <button onClick={() => startEdit(m)}>Sửa</button>
                                <button onClick={() => revokeMessage(m)}>Thu hồi</button>
                            </>
                        )}
                    </div>
                )}
                {m.pending && (
                    <button className="retry-send" onClick={retry}>
                        Thử gửi lại
                    </button>
                )}
            </div>
        </article>
    );
}
