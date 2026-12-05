import React, { useState, useEffect } from "react";
import { fetchFile } from "../../services/api.js";
import { sizeText } from "../../utils/data.js";
import { Download } from "lucide-react";
export default function VideoAttachment({ file, onDownload }) {
    const [src, setSrc] = useState(""),
        [loading, setLoading] = useState(true),
        [error, setError] = useState("");
    useEffect(() => {
        const controller = new AbortController();
        let objectUrl;
        setSrc("");
        setLoading(true);
        setError("");
        fetchFile(file.data, {
            signal: controller.signal,
        })
            .then((blob) => {
                if (controller.signal.aborted) return;
                objectUrl = URL.createObjectURL(blob);
                setSrc(objectUrl);
                setLoading(false);
            })
            .catch((e) => {
                if (!controller.signal.aborted) {
                    setError(e.message);
                    setLoading(false);
                }
            });
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [file.data]);
    return (
        <div className="video-attachment">
            <video
                src={src || undefined}
                controls
                playsInline
                preload="metadata"
                aria-label={file.name || "Video đã chia sẻ"}
                onError={() => {
                    if (src) setError("Trình duyệt không phát được định dạng này. Bạn có thể tải video về máy.");
                }}
            />
            {loading && <p role="status">Đang tải video…</p>}
            {error && <p role="alert">{error}</p>}
            <div className="video-caption">
                <span>
                    {file.name}
                    <small>{sizeText(file.size)}</small>
                </span>
                <button type="button" aria-label={"Tải video " + file.name} onClick={() => onDownload(file)}>
                    <Download size={18} />
                </button>
            </div>
        </div>
    );
}
