import { MessageCircle, Users, GraduationCap, Settings } from "lucide-react";
import IconButton from "../common/IconButton.jsx";
import Avatar from "../common/Avatar.jsx";
import React from "react";
export default function NavigationRail({ me, nav, openModal, setMobileChat, setNav, setQuery, setTab }) {
    return (
        <nav className="nav-rail" aria-label="Điều hướng chính">
            <button
                className="rail-logo"
                title="PTITChat"
                onClick={() => {
                    setNav("messages");
                    setTab("all");
                    setQuery("");
                    setMobileChat(false);
                }}
            >
                <MessageCircle size={30} />
                <i />
            </button>
            <div className="rail-links">
                <IconButton
                    label="Tin nhắn"
                    className={nav === "messages" ? "active" : ""}
                    onClick={() => {
                        setNav("messages");
                        setTab("all");
                        setQuery("");
                        setMobileChat(false);
                    }}
                >
                    <MessageCircle size={23} />
                    <span className="rail-notification" />
                </IconButton>
                <IconButton
                    label="Danh bạ"
                    className={nav === "contacts" ? "active" : ""}
                    onClick={() => {
                        setNav("contacts");
                        setMobileChat(false);
                    }}
                >
                    <Users size={23} />
                </IconButton>
                <IconButton
                    label="Nhóm của tôi"
                    className={nav === "groups" ? "active" : ""}
                    onClick={() => {
                        setNav("groups");
                        setTab("groups");
                        setMobileChat(false);
                    }}
                >
                    <GraduationCap size={24} />
                </IconButton>
            </div>
            <div className="rail-bottom">
                <IconButton label="Cài đặt" onClick={() => openModal("settings")}>
                    <Settings size={22} />
                </IconButton>
                <button className="rail-profile" aria-label="Hồ sơ của tôi" onClick={() => openModal("profile")}>
                    <Avatar person={me} size="small" />
                </button>
            </div>
        </nav>
    );
}
