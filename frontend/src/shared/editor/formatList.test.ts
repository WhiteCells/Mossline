import assert from "node:assert/strict";
import test from "node:test";
import { formatList } from "./formatList.ts";

test("选区中逐行生成项目，保留空行及选区外的文字", () => {
  const sample = "正文\n第一行\n第二行\n\n第三行\n结尾";
  const result = formatList(sample, 3, sample.indexOf("结尾"), "unordered");
  assert.equal(result.value, "正文\n- 第一行\n- 第二行\n\n- 第三行\n结尾");
  assert.equal(
    result.value.slice(result.selectionStart, result.selectionEnd),
    "- 第一行\n- 第二行\n\n- 第三行\n",
  );
});

test("有序列表嵌套层级独立编号，子项对齐父项正文", () => {
  const sample = "第一项\n  子项一\n  子项二\n第二项\n  子项";
  const result = formatList(sample, 0, sample.length, "ordered");
  assert.equal(
    result.value,
    "1. 第一项\n   1. 子项一\n   2. 子项二\n2. 第二项\n   1. 子项",
  );
  const ten = "项\n".repeat(9) + "第十项\n  子项";
  assert.match(
    formatList(ten, 0, ten.length, "ordered").value,
    /10\. 第十项\n {4}1\. 子项$/,
  );
});

test("转换现有任务保留完成状态，重复点击不会叠加标记", () => {
  const sample = "- [x] 第一项\n  * 子项\n2. 第二项";
  const result = formatList(sample, 0, sample.length, "task");
  assert.equal(result.value, "- [x] 第一项\n  - [ ] 子项\n- [ ] 第二项");
  assert.deepEqual(
    formatList(
      result.value,
      result.selectionStart,
      result.selectionEnd,
      "task",
    ),
    result,
  );
});

test("空选区插入项目时保留行首缩进并只选中可替换文字", () => {
  const sample = "- 父项\n  ";
  const result = formatList(sample, sample.length, sample.length, "task");
  assert.equal(result.value, "- 父项\n  - [ ] 待办事项");
  assert.equal(
    result.value.slice(result.selectionStart, result.selectionEnd),
    "待办事项",
  );
});
