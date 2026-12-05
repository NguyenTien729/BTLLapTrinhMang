import PrivateImage from "../common/PrivateImage.jsx";
import React from "react";
export default function StoredImage({ file, onClick, className = "" }) {
    return file?.data ? (
        <PrivateImage
            className={className}
            src={file.data}
            alt={file.name || "Ảnh đã chia sẻ"}
            onClick={() => onClick?.(file.data)}
        />
    ) : (
        <span className="image-placeholder">Không tải được ảnh</span>
    );
}
