import assert from "node:assert/strict";
import test from "node:test";
import { ApiError } from "../../../shared/api/admin/client.ts";
import { getAbout, saveAbout } from "./aboutApi.ts";

test("只有关于页资源不存在时才使用空白草稿", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { code: 404, msg: "资源不存在", data: null, error_code: "NOT_FOUND" },
      { status: 404 },
    ),
  );
  assert.equal(await getAbout(), null);
});

test("代理返回的 HTML 404 保留为加载错误", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<html>Not Found</html>", { status: 404 }),
  );
  await assert.rejects(
    getAbout(),
    (error) => error instanceof ApiError && error.status === 404,
  );
});

test("成功响应中的空正文仍是有效草稿", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      code: 200,
      msg: "",
      data: { id: 1, content: "", status: "draft" },
    }),
  );
  assert.equal((await getAbout())?.content, "");
});

test("保存时提交明确的发布状态，并读取服务端保存结果", async (t) => {
  const input = {
    content: "# 关于本站",
    status: "published",
    attachment_relation_key: "example-key",
  } as const;
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async (url: string, request: RequestInit) => {
      assert.equal(url, "/api/about");
      assert.equal(request.method, "PUT");
      assert.equal(request.body, JSON.stringify(input));
      return Response.json({
        code: 200,
        msg: "",
        data: { id: 1, content: input.content, status: "published" },
      });
    },
  );
  assert.equal((await saveAbout(input)).status, "published");
  assert.equal(fetch.mock.callCount(), 1);
});

test("接口误返 HTML 时提示错误，避免把已有正文当成空值", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("<html>Admin</html>", { status: 200 }),
  );
  await assert.rejects(getAbout(), /接口返回了无效的数据/);
});
