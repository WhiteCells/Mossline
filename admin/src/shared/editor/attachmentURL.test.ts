import assert from "node:assert/strict";
import test from "node:test";
import { localAttachmentURL } from "./attachmentURL.ts";

const base = "https://blog.example/admin/posts/1/edit";

test("仅为站内上传目录启用登录预览", () => {
  const absolute = "https://blog.example/uploads/封面.png?size=1";
  assert.equal(
    localAttachmentURL("/uploads/封面.png?size=1", base),
    encodeURI(absolute),
  );
  assert.equal(localAttachmentURL(absolute, base), encodeURI(absolute));
});

test("外部、路径跳转及非上传地址不附带登录信息", () => {
  for (const src of [
    "https://remote.example/uploads/a.png",
    "//blog.example.evil.example/uploads/a.png",
    "https://blog.example@remote.example/uploads/a.png",
    "https://blog.example:9000/uploads/a.png",
    "http://blog.example/uploads/a.png",
    "/uploads/../api/me",
    "/uploads/%2e%2e/api/me",
    "/uploads-other/a.png",
    "/api/attachment/1",
    "https://[",
    "data:image/png;base64,YQ==",
  ])
    assert.equal(localAttachmentURL(src, base), null, src);
});
