import Modal from "./Modal.jsx";
import PrivateImage from "./PrivateImage.jsx";
import Avatar from "./Avatar.jsx";
import {
    GraduationCap,
    MessageCircle,
    Users,
    Search,
    Check,
    Plus,
    Camera,
    LogOut,
    ChevronRight,
    Globe,
    ShieldCheck,
} from "lucide-react";
import { normalize } from "../../utils/data.js";
import StoredImage from "../chat/StoredImage.jsx";
import FileAttachment from "../chat/FileAttachment.jsx";
import React from "react";
import FriendButton from './FriendButton.jsx';
import GroupMembersModal from '../chat/GroupMembersModal.jsx';
import LeaveGroupModal from '../chat/LeaveGroupModal.jsx';
export default function AppModals({
    active,
    upsertConversation,
    onLeaveGroup,
    activeMembers,
    avatarInput,
    chosen,
    connected,
    createConversation,
    data,
    download,
    files,
    groupDescription,
    groupName,
    logout,
    me,
    memberQuery,
    messages,
    modal,
    modalError,
    onlineLabel,
    openModal,
    photos,
    profile,
    saveProfile,
    server,
    setChosen,
    setGroupDescription,
    setGroupName,
    setMemberQuery,
    setModal,
    setModalError,
    setProfile,
    updateGroup,
}) {
    if (modal === 'members' || modal === 'addmembers') return <GroupMembersModal active={active} me={me} people={data.people} initialView={modal} onUpdated={upsertConversation} onClose={() => setModal(null)} onPerson={p => {
        if (p.id === me.id) { openModal('profile'); setModal({type:'profile', returnTo:'members', conversationId:active.id}); }
        else setModal({type:'person', person:p, returnTo:'members', conversationId:active.id});
    }}/>;
    if (modal === 'leavegroup') return <LeaveGroupModal active={active} me={me} onLeft={onLeaveGroup} onClose={() => setModal(null)}/>;
    return (
        <Modal
            onBack={modal?.returnTo === 'members' && modal.conversationId === active?.id ? () => setModal('members') : undefined}
            title={
                typeof modal === "object"
                    ? modal.type === "image"
                        ? modal.name
                        : modal.type === 'profile' ? 'Hồ sơ của tôi' : modal.type === "editHistory"
                          ? "Lịch sử chỉnh sửa"
                          : "Hồ sơ người dùng"
                    : {
                          group: "Tạo nhóm mới",
                          new: "Cuộc trò chuyện mới",
                          profile: "Hồ sơ của tôi",
                          members: "Thành viên nhóm",
                          media: "Ảnh đã chia sẻ",
                          files: "Tệp đã chia sẻ",
                          settings: "Cài đặt",
                          editgroup: "Chỉnh sửa nhóm",
                      }[modal]
            }
            onClose={() => setModal(null)}
            wide={modal?.type === "image"}
        >
            {modal?.type === "editHistory" &&
                (() => {
                    const message = messages.find((m) => m.id === modal.messageId);
                    if (!message || message.isRecall) return <p>Tin nhắn không còn khả dụng.</p>;
                    return (
                        <div className="edit-history">
                            <p className="modal-description">Các phiên bản được hiển thị từ cũ đến mới.</p>
                            {!message.editHistory?.length && (
                                <p>Chưa lưu được nội dung các lần sửa trước của tin nhắn này.</p>
                            )}
                            {message.editHistory?.map((entry, index) => (
                                <section className="edit-history-entry" key={index}>
                                    <b>Phiên bản {index + 1}</b>
                                    <time dateTime={entry.savedAt}>
                                        {new Date(entry.savedAt).toLocaleString("vi-VN")}
                                    </time>
                                    <p>{entry.text || "(Không có nội dung văn bản)"}</p>
                                </section>
                            ))}
                            <section className="edit-history-entry current">
                                <b>Hiện tại</b>
                                <time dateTime={message.editedAt}>
                                    {new Date(message.editedAt || message.time).toLocaleString("vi-VN")}
                                </time>
                                <p>{message.text}</p>
                            </section>
                        </div>
                    );
                })()}
            {modal?.type === "image" && <PrivateImage className="lightbox-image" src={modal.src} alt={modal.name} />}
            {modal?.type === "person" && (
                <div className="person-profile">
                    <FriendButton personId={modal.person.id}/>
                    <Avatar person={modal.person} size="large" online />
                    <h2>{modal.person.name}</h2>
                    <p>@{modal.person.username}</p>
                    <span className="profile-status">
                        <i className={`status-dot ${modal.person.online ? "" : "offline"}`} />
                        {modal.person.online ? onlineLabel : "Offline"}
                    </span>
                    <p>{modal.person.bio || "Xin chào, mình đang sử dụng PTITChat!"}</p>
                    {modal.person.studentId && (
                        <div className="profile-detail">
                            <GraduationCap size={18} />
                            {modal.person.studentId}
                        </div>
                    )}
                    <button className="primary" onClick={() => createConversation("direct", [modal.person.id])}>
                        <MessageCircle size={18} />
                        Nhắn tin
                    </button>
                </div>
            )}
            {(modal === "new" || modal === "group") && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (modal === "group") {
                            if (!groupName.trim()) return setModalError("Vui lòng nhập tên nhóm.");
                            if (chosen.length < 2) return setModalError("Chọn ít nhất 2 thành viên để tạo nhóm.");
                            createConversation("group", chosen, groupName.trim());
                        }
                    }}
                >
                    {modal === "group" && (
                        <label>
                            Tên nhóm
                            <div className="input-wrap">
                                <Users size={18} />
                                <input
                                    autoFocus
                                    maxLength={60}
                                    required
                                    placeholder="Ví dụ: Nhóm đồ án PTIT"
                                    value={groupName}
                                    onChange={(e) => setGroupName(e.target.value)}
                                />
                            </div>
                        </label>
                    )}
                    <p className="modal-description">
                        {modal === "group"
                            ? "Chọn những người bạn muốn kết nối cùng."
                            : "Tìm một người bạn và bắt đầu cuộc trò chuyện."}
                    </p>
                    <div className="input-wrap">
                        <Search size={17} />
                        <input
                            aria-label="Tìm thành viên"
                            placeholder="Tìm theo tên hoặc email..."
                            value={memberQuery}
                            onChange={(e) => setMemberQuery(e.target.value)}
                        />
                    </div>
                    <div className="member-select-list">
                        {data.people
                            .filter(
                                (p) =>
                                    p.id !== me.id &&
                                    normalize(p.name + " " + p.username + " " + (p.email || "")).includes(
                                        normalize(memberQuery),
                                    ),
                            )
                            .map((p) => (
                                <button
                                    type="button"
                                    className={`member-choice ${chosen.includes(p.id) ? "checked" : ""}`}
                                    key={p.id}
                                    onClick={() =>
                                        modal === "new"
                                            ? createConversation("direct", [p.id])
                                            : setChosen((c) =>
                                                  c.includes(p.id) ? c.filter((id) => id !== p.id) : [...c, p.id],
                                              )
                                    }
                                >
                                    <Avatar person={p} online />
                                    <span>
                                        <b>{p.name}</b>
                                        <small>@{p.username}</small>
                                    </span>
                                    {modal === "group" ? (
                                        <i>{chosen.includes(p.id) && <Check size={13} />}</i>
                                    ) : (
                                        <MessageCircle size={18} />
                                    )}
                                </button>
                            ))}
                    </div>
                    {modalError && (
                        <p className="form-error" role="alert">
                            {modalError}
                        </p>
                    )}
                    {modal === "group" && (
                        <div className="modal-footer">
                            <span>Đã chọn {chosen.length} thành viên</span>
                            <button className="primary" type="submit">
                                <Plus size={17} />
                                Tạo nhóm
                            </button>
                        </div>
                    )}
                </form>
            )}
            {(modal === "profile" || modal?.type === 'profile') && (
                <form onSubmit={saveProfile}>
                    <div className="edit-avatar">
                        <Avatar person={profile} size="large" />
                        <button
                            type="button"
                            className="icon-btn"
                            aria-label="Đổi ảnh đại diện"
                            onClick={() => avatarInput.current.click()}
                        >
                            <Camera size={18} />
                        </button>
                        <input
                            hidden
                            ref={avatarInput}
                            accept="image/*"
                            type="file"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (!file.type.startsWith("image/")) return setModalError("Vui lòng chọn một tệp ảnh.");
                                if (file.size > 1024 * 1024) return setModalError("Ảnh đại diện tối đa 1 MB.");
                                const r = new FileReader();
                                r.onload = () =>
                                    setProfile((p) => ({
                                        ...p,
                                        avatar: r.result,
                                    }));
                                r.readAsDataURL(file);
                            }}
                        />
                    </div>
                    <p className="profile-username">@{me.username}</p>
                    <label>
                        Họ và tên
                        <input
                            className="plain-input"
                            maxLength={60}
                            required
                            value={profile.name || ""}
                            onChange={(e) =>
                                setProfile((p) => ({
                                    ...p,
                                    name: e.target.value,
                                }))
                            }
                        />
                    </label>
                    <div className="form-two-col">
                        <label>
                            Mã sinh viên
                            <input
                                className="plain-input"
                                maxLength={30}
                                placeholder="B21DCCN001"
                                value={profile.studentId || ""}
                                onChange={(e) =>
                                    setProfile((p) => ({
                                        ...p,
                                        studentId: e.target.value,
                                    }))
                                }
                            />
                        </label>
                        <label>
                            Email
                            <input
                                className="plain-input"
                                type="email"
                                readOnly
                                maxLength={254}
                                placeholder="ban@ptit.edu.vn"
                                value={profile.email || ""}
                                onChange={(e) =>
                                    setProfile((p) => ({
                                        ...p,
                                        email: e.target.value,
                                    }))
                                }
                            />
                        </label>
                    </div>
                    <label>
                        Giới thiệu
                        <textarea
                            className="plain-input"
                            rows={3}
                            maxLength={160}
                            placeholder="Chia sẻ một chút về bạn..."
                            value={profile.bio || ""}
                            onChange={(e) =>
                                setProfile((p) => ({
                                    ...p,
                                    bio: e.target.value,
                                }))
                            }
                        />
                    </label>
                    {modalError && (
                        <p role="alert" className="form-error">
                            {modalError}
                        </p>
                    )}
                    <div className="modal-footer">
                        <button type="button" className="text-danger" onClick={logout}>
                            <LogOut size={16} />
                            Đăng xuất
                        </button>
                        <button className="primary" type="submit">
                            Lưu thay đổi
                            <Check size={17} />
                        </button>
                    </div>
                </form>
            )}
            {modal === "media" && (
                <div className="gallery">
                    {photos.map((m) =>
                        m.image ? (
                            <PrivateImage
                                key={m.id}
                                src={m.image}
                                alt="Ảnh đã chia sẻ"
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
                                key={m.id}
                                file={m.file}
                                onClick={(src) =>
                                    setModal({
                                        type: "image",
                                        src,
                                        name: m.file.name,
                                    })
                                }
                            />
                        ),
                    )}
                    {!photos.length && <p>Chưa có ảnh trong cuộc trò chuyện này.</p>}
                </div>
            )}
            {modal === "files" && (
                <div className="all-files">
                    {files.map((m) => (
                        <FileAttachment key={m.id} file={m.file} onOpen={download} />
                    ))}
                    {!files.length && <p>Chưa có tệp trong cuộc trò chuyện này.</p>}
                </div>
            )}
            {modal === "settings" && (
                <div className="settings-content">
                    <div className="settings-account">
                        <Avatar person={me} />
                        <span>
                            <b>{me.name}</b>
                            <small>@{me.username}</small>
                        </span>
                        <button onClick={() => openModal("profile")}>Chỉnh sửa</button>
                    </div>
                    <div className="settings-info">
                        <Globe size={20} />
                        <div>
                            <b>Ngôn ngữ</b>
                            <small>Tiếng Việt</small>
                        </div>
                        <Check size={17} />
                    </div>
                    <div className="settings-info">
                        <ShieldCheck size={20} />
                        <div>
                            <b>{server ? "Chế độ máy chủ" : "Chế độ trải nghiệm"}</b>
                            <small>
                                {server
                                    ? "REST API & Socket.IO · " + (connected ? "Đã kết nối" : "Mất kết nối")
                                    : "Dữ liệu được lưu trên trình duyệt này"}
                            </small>
                        </div>
                    </div>
                    <p className="modal-description">
                        {server
                            ? "Trạng thái trực tuyến và tin nhắn được đồng bộ giữa các tài khoản qua máy chủ."
                            : "Để nhắn tin giữa nhiều thiết bị, chạy máy chủ Node.js, sau đó chọn “Kết nối máy chủ Node.js” ở màn hình đăng nhập. Trạng thái Online trong demo là dữ liệu minh họa."}
                    </p>
                    <button className="settings-logout" onClick={logout}>
                        <LogOut size={18} />
                        Đăng xuất
                    </button>
                    <p className="version">PTITChat 1.0 · Kết nối không khoảng cách</p>
                </div>
            )}
            {modal === "editgroup" && (
                <form onSubmit={updateGroup}>
                    <label>
                        Tên nhóm
                        <input
                            className="plain-input"
                            required
                            maxLength={60}
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                        />
                    </label>
                    <label>
                        Giới thiệu
                        <textarea
                            className="plain-input"
                            rows={3}
                            maxLength={240}
                            value={groupDescription}
                            onChange={(e) => setGroupDescription(e.target.value)}
                        />
                    </label>
                    {modalError && <p className="form-error">{modalError}</p>}
                    <div className="modal-footer">
                        <span />
                        <button className="primary" type="submit">
                            Lưu thay đổi
                            <Check size={17} />
                        </button>
                    </div>
                </form>
            )}
        </Modal>
    );
}
