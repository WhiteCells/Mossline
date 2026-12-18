import assert from "node:assert/strict";
import test from "node:test";
import { postDateFilter, recentPostDateRange } from "./postDateRange.ts";

test("快捷范围包含当天，跨月和跨年时仍取本地日历日", () => {
  const today = new Date(2027, 0, 3, 0, 15);
  assert.deepEqual(recentPostDateRange(7, today), {
    start: "2026-12-28",
    end: "2027-01-03",
  });
  assert.deepEqual(recentPostDateRange(30, today), {
    start: "2026-12-05",
    end: "2027-01-03",
  });
});

test("从分享链接还原完整范围，也支持单日筛选", () => {
  assert.deepEqual(postDateFilter("2028-02-29", "2028-03-01").value, {
    start: "2028-02-29",
    end: "2028-03-01",
  });
  assert.deepEqual(postDateFilter("2026-05-01", "2026-05-01").value, {
    start: "2026-05-01",
    end: "2026-05-01",
  });
});

test("单边日期保留原筛选含义，也可清除", () => {
  assert.deepEqual(postDateFilter("2026-05-01"), {
    value: null,
    placeholder: "2026-05-01 起",
    showLegacyClear: true,
  });
  assert.deepEqual(postDateFilter(undefined, "2026-05-10"), {
    value: null,
    placeholder: "截至 2026-05-10",
    showLegacyClear: true,
  });
});

test("空值和不合法的区间不会传到日历", () => {
  assert.equal(postDateFilter().showLegacyClear, false);
  for (const [start, end] of [
    ["2027-02-29", "2027-03-01"],
    ["2026-05-10", "2026-05-01"],
    ["无效日期", "2026-05-10"],
  ]) {
    assert.equal(postDateFilter(start, end).value, null);
    assert.equal(postDateFilter(start, end).showLegacyClear, true);
  }
});
