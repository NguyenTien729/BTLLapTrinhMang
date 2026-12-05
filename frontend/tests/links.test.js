import { test } from "node:test";
import assert from "node:assert/strict";
import { messageParts } from "../src/services/links.js";

test("links preserve text, newlines, query strings and surrounding punctuation", () => {
    const text = "Xem (https://example.com/a?q=1&x=2).\nwww.example.org/test và https://example.com/a_(b)!";
    const parts = messageParts(text);
    assert.equal(parts.map((p) => p.text).join(""), text);
    assert.deepEqual(
        parts.filter((p) => p.href).map((p) => p.href),
        ["https://example.com/a?q=1&x=2", "https://www.example.org/test", "https://example.com/a_(b)"],
    );
});
test("unsafe schemes and credential URLs are not links", () => {
    const text = "javascript:alert(1) data:text/html,test https://user:secret@example.com ftp://example.com";
    assert.equal(messageParts(text).filter((p) => p.href).length, 0);
    assert.equal(
        messageParts(text)
            .map((p) => p.text)
            .join(""),
        text,
    );
});
test("HTML remains plain text and invalid URLs do not break rendering", () => {
    const text = "<script>alert(1)</script> https:// và https://example.com";
    const parts = messageParts(text);
    assert.equal(parts.map((p) => p.text).join(""), text);
    assert.equal(parts.filter((p) => p.href).length, 1);
    assert.deepEqual(messageParts(""), []);
});
