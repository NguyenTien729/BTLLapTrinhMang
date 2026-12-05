import { Paperclip, X } from "lucide-react";
import { sizeText } from "../../utils/data.js";
import IconButton from "../common/IconButton.jsx";
import React from "react";
export default function AttachmentPreview({ pending, setPending }) {
    return (
        <div className="attachment-preview">
            <Paperclip size={18} />
            <div>
                <b>{pending.name}</b>
                <small>{sizeText(pending.size)}</small>
            </div>
            <IconButton label="Bỏ tệp đính kèm" onClick={() => setPending(null)} type="button">
                <X size={17} />
            </IconButton>
        </div>
    );
}
