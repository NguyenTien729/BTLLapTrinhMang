import { FileText, Download } from "lucide-react";
import { sizeText } from "../../utils/data.js";
import React from "react";
export default function FileAttachment({ file, onOpen }) {
    return (
        <button className="file-card" onClick={() => onOpen(file)}>
            <span className={`file-icon ${file.type?.includes("pdf") ? "pdf" : ""}`}>
                <FileText size={23} />
                <small>{file.type?.includes("pdf") ? "PDF" : "FILE"}</small>
            </span>
            <span className="file-label">
                <b>{file.name}</b>
                <small>
                    {sizeText(file.size)} · {file.type?.includes("pdf") ? "Tài liệu PDF" : "Tệp đính kèm"}
                </small>
            </span>
            <Download size={17} />
        </button>
    );
}
