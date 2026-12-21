import assert from "node:assert/strict";
import test from "node:test";
import { createRandomId } from "./randomId.ts";

test("不依赖 randomUUID 也可生成不同的 UUID v4", (t) => {
  t.mock.method(crypto, "randomUUID", () => {
    throw new Error("randomUUID 不可用");
  });
  const first = createRandomId();
  const second = createRandomId();
  assert.match(
    first,
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,
  );
  assert.notEqual(first, second);
});
