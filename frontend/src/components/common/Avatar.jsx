import { Users } from "lucide-react";
import PrivateImage from "./PrivateImage.jsx";
import { initials } from "../../utils/data.js";
import React from "react";
export default function Avatar({ person, group, size = "", online = false, onClick }) {
    return (
        <span
            onClick={onClick}
            className={`avatar ${group ? "group-avatar" : ""} ${size}`}
            style={{
                "--avatar-color": group?.color || person?.color || "#a6828f",
            }}
        >
            {group ? (
                <Users size={size === "large" ? 30 : 21} />
            ) : person?.avatar ? (
                <PrivateImage src={person.avatar} alt={person.name} />
            ) : (
                initials(person?.name)
            )}
            {online && <i className={person?.online ? "presence online" : "presence"} />}
        </span>
    );
}
