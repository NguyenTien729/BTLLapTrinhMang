import React, { useState, useEffect } from "react";
import { fetchFile } from "../../services/api.js";
export default function PrivateImage({ src, alt, ...props }) {
    const [resolved, setResolved] = useState("");
    useEffect(() => {
        if (!src?.startsWith("/uploads/")) {
            setResolved(src || "");
            return;
        }
        setResolved("");
        const controller = new AbortController();
        let objectUrl;
        fetchFile(src, {
            signal: controller.signal,
        })
            .then((blob) => {
                if (controller.signal.aborted) return;
                objectUrl = URL.createObjectURL(blob);
                setResolved(objectUrl);
            })
            .catch(() => {});
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [src]);
    return resolved ? (
        <img src={resolved} alt={alt} {...props} />
    ) : (
        <span className="image-placeholder" role="img" aria-label={alt || "Ảnh không khả dụng"}>
            Ảnh không khả dụng
        </span>
    );
}
