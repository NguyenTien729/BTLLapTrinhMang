// Keep message text as React text nodes. Never insert link content as HTML.
export function messageParts(text) {
    const parts = [];
    const pattern = /(?:https?:\/\/|www\.)[^\s<>"\u0027]+/gi;
    let cursor = 0;
    for (const match of String(text).matchAll(pattern)) {
        let label = match[0].replace(/[.,!?;:]+$/, "");
        for (const [open, close] of [
            ["(", ")"],
            ["[", "]"],
            ["{", "}"],
        ]) {
            while (label.endsWith(close) && label.split(close).length > label.split(open).length)
                label = label.slice(0, -1);
        }
        label = label.replace(/[.,!?;:]+$/, "");
        let url;
        try {
            url = new URL(/^www\./i.test(label) ? "https://" + label : label);
            if (!["https:", "http:"].includes(url.protocol) || !url.hostname || url.username || url.password) continue;
        } catch {
            continue;
        }
        if (match.index > cursor) parts.push({ text: text.slice(cursor, match.index) });
        parts.push({ text: label, href: url.href, hostname: url.hostname });
        cursor = match.index + label.length;
    }
    if (cursor < text.length) parts.push({ text: text.slice(cursor) });
    return parts;
}
