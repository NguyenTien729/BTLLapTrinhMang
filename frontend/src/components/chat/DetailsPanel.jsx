import IconButton from "../common/IconButton.jsx";
import { PanelRightClose, BellOff, Bell, Search, Settings, User, UserPlus, ChevronRight, GraduationCap, LogOut } from "lucide-react";
import Avatar from "../common/Avatar.jsx";
import PrivateImage from "../common/PrivateImage.jsx";
import StoredImage from "./StoredImage.jsx";
import FileAttachment from "./FileAttachment.jsx";
import React from "react";
export default function DetailsPanel({
    active,
    activeMembers,
    download,
    files,
    me,
    muted,
    openModal,
    other,
    photos,
    selected,
    setChatSearch,
    setMessageQuery,
    setModal,
    setRight,
    title,
    toggleMute,
}) {
    return (
        <aside className="details-panel">
            <div className="details-title">
                <h3>Thông tin {active.type === "group" ? "nhóm" : "cuộc trò chuyện"}</h3>
                <IconButton label="Ẩn thông tin" onClick={() => setRight(false)}>
                    <PanelRightClose size={18} />
                </IconButton>
            </div>
            <div className="group-profile">
                <div className="profile-avatar-wrap">
                    <Avatar
                        person={active.type === "direct" ? other(active) : null}
                        group={active.type === "group" ? active : null}
                        size="large"
                    />
                    <span>{active.type === "group" ? "🎓" : "✨"}</span>
                </div>
                <h2>{title(active)}</h2>
                <p>
                    {active.type === "group"
                        ? `${active.members.length} thành viên · Nhóm học tập`
                        : `@${other(active).username}`}
                </p>
                <div className="group-actions">
                    <button onClick={toggleMute}>
                        <span>{muted.includes(selected) ? <BellOff size={18} /> : <Bell size={18} />}</span>
                        {muted.includes(selected) ? "Bật thông báo" : "Thông báo"}
                    </button>
                    <button
                        onClick={() => {
                            setChatSearch(true);
                            setMessageQuery("");
                        }}
                    >
                        <span>
                            <Search size={18} />
                        </span>
                        Tìm kiếm
                    </button>
                    {active.type === 'group' && <button onClick={() => openModal('addmembers')} disabled={active.admin !== me.id} title={active.admin === me.id ? 'Thêm thành viên' : 'Chỉ quản trị viên có thể thêm thành viên'}><span><UserPlus size={18}/></span>Thêm thành viên</button>}
                    <button
                        onClick={() =>
                            active.type === "group"
                                ? openModal("editgroup")
                                : setModal({
                                      type: "person",
                                      person: other(active),
                                  })
                        }
                    >
                        <span>{active.type === "group" ? <Settings size={18} /> : <User size={18} />}</span>
                        {active.type === "group" ? "Chỉnh sửa" : "Hồ sơ"}
                    </button>
                </div>
            </div>
            <div className="detail-section about">
                <h4>Giới thiệu</h4>
                <p>
                    {active.type === "group"
                        ? active.description || "Chia sẻ ý tưởng, giữ kết nối và cùng nhau tiến xa."
                        : other(active).bio || "Xin chào, mình đang sử dụng PTITChat!"}
                </p>
            </div>
            {active.type === "group" && (
                <div className="detail-section">
                    <div className="detail-heading">
                        <h4>
                            Thành viên <span>{active.members.length}</span>
                        </h4>
                        <button onClick={() => openModal("members")}>
                            Xem tất cả
                            <ChevronRight size={12} />
                        </button>
                    </div>
                    <div className="member-preview">
                        {activeMembers.slice(0, 5).map((p) => (
                            <button
                                key={p.id}
                                title={p.name}
                                onClick={() =>
                                    p.id === me.id
                                        ? openModal("profile")
                                        : setModal({
                                              type: "person",
                                              person: p,
                                          })
                                }
                            >
                                <Avatar person={p} online size="small" />
                                <small>{p.name.split(" ").at(-1)}</small>
                            </button>
                        ))}
                    </div>
                </div>
            )}
            <div className="detail-section">
                <div className="detail-heading">
                    <h4>
                        Ảnh & video <span>{photos.length}</span>
                    </h4>
                    <button onClick={() => openModal("media")}>
                        Xem tất cả
                        <ChevronRight size={12} />
                    </button>
                </div>
                <div className="media-grid">
                    {photos.slice(-3).map((m) => (
                        <div key={m.id}>
                            {m.image ? (
                                <PrivateImage
                                    src={m.image}
                                    alt="Ảnh trong cuộc trò chuyện"
                                    onClick={() =>
                                        setModal({
                                            type: "image",
                                            src: m.image,
                                            name: "Ảnh đã chia sẻ",
                                        })
                                    }
                                />
                            ) : (
                                <StoredImage
                                    file={m.file}
                                    onClick={(src) =>
                                        setModal({
                                            type: "image",
                                            src,
                                            name: m.file.name,
                                        })
                                    }
                                />
                            )}
                        </div>
                    ))}
                    {!photos.length && <p className="detail-empty">Ảnh được chia sẻ sẽ hiện ở đây.</p>}
                </div>
            </div>
            <div className="detail-section shared-files">
                <div className="detail-heading">
                    <h4>
                        Tệp đã chia sẻ <span>{files.length}</span>
                    </h4>
                    <button onClick={() => openModal("files")}>
                        Tất cả
                        <ChevronRight size={12} />
                    </button>
                </div>
                {files.slice(-2).map((m) => (
                    <FileAttachment key={m.id} file={m.file} onOpen={download} />
                ))}
                {!files.length && <p className="detail-empty">Chưa có tệp đính kèm.</p>}
            </div>
            {active.type === 'group' && <div className="detail-section leave-group-section"><button type="button" className="leave-group-button" onClick={() => openModal('leavegroup')}><LogOut size={17}/>Rời khỏi nhóm</button></div>}
            <div className="details-bottom">
                <div className="ptit-seal">
                    <GraduationCap size={24} />
                </div>
                <p>
                    Gắn kết hôm nay.
                    <br />
                    <b>Vững bước ngày mai.</b>
                </p>
                <span>
                    MADE WITH <b>♡</b> AT PTIT
                </span>
            </div>
        </aside>
    );
}
