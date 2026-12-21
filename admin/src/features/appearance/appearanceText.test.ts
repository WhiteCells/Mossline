import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultHomepageSubtitle,
  defaultHomepageTitle,
  normalizeHomepageText,
} from "../../../../frontend/appearance.ts";
import { validateHomepageText } from "./appearanceText.ts";

test("缺失文案时保留原有首页标题和简介", () => {
  assert.deepEqual(normalizeHomepageText({}), {
    homepage_title: defaultHomepageTitle,
    homepage_subtitle: defaultHomepageSubtitle,
  });
});

test("空标题预览默认值，空简介保持隐藏", () => {
  assert.deepEqual(
    normalizeHomepageText({ homepage_title: "  ", homepage_subtitle: "" }),
    { homepage_title: defaultHomepageTitle, homepage_subtitle: "" },
  );
});

test("校验首页文案长度和单行文本", () => {
  assert.equal(validateHomepageText("  🌿".repeat(80), 240), undefined);
  assert.equal(
    validateHomepageText("  " + "🌿".repeat(80) + "  ", 80),
    undefined,
  );
  assert.equal(
    validateHomepageText("🌿".repeat(81), 80),
    "最多输入 80 个字符。",
  );
  assert.equal(validateHomepageText("简称\n正文", 80), "请输入单行文本。");
  assert.equal(validateHomepageText("简称\u2028正文", 80), "请输入单行文本。");
});
