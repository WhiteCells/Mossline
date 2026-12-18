import type { ISODateString } from "@astryxdesign/core/Calendar";
import type {
  DateRange,
  DateRangePreset,
} from "@astryxdesign/core/DateRangeInput";

function localDateOnly(date: Date): ISODateString {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}` as ISODateString;
}

/** 用本地日历日计算快捷范围，起止日期均计入。 */
export function recentPostDateRange(
  days: number,
  today = new Date(),
): DateRange {
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));
  return { start: localDateOnly(start), end: localDateOnly(today) };
}

export const postDateRangePresets: readonly DateRangePreset[] = [
  { label: "最近 7 天", getRange: () => recentPostDateRange(7) },
  { label: "最近 30 天", getRange: () => recentPostDateRange(30) },
];

function isDateOnly(value?: string): value is ISODateString {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
  );
}

/** 保留旧链接中的单边筛选，只有完整且有效的日期范围才交给日历。 */
export function postDateFilter(from?: string, to?: string) {
  const start = isDateOnly(from) ? from : undefined;
  const end = isDateOnly(to) ? to : undefined;

  if (start && end && start <= end) {
    const value: DateRange = { start, end };
    return { value, placeholder: "选择发布时间", showLegacyClear: false };
  }

  return {
    value: null,
    placeholder:
      start && !to
        ? `${start} 起`
        : end && !from
          ? `截至 ${end}`
          : "选择发布时间",
    showLegacyClear: Boolean(from || to),
  };
}
