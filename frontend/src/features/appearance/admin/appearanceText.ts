export const homepageTextFields = [
  {
    field: "homepage_title",
    label: "首页标题",
    placeholder: "输入站点名称",
    description: "用于站点导航、管理端和浏览器标签页。清空后恢复默认站名。",
    limit: 80,
  },
  {
    field: "homepage_subtitle",
    label: "首页简介",
    placeholder: "输入显示在标题下方的简介",
    description: "留空时不显示简介。",
    limit: 160,
  },
] as const;

export function validateHomepageText(value: string, limit: number) {
  const trimmed = value.trim();
  if (Array.from(trimmed).length > limit) return `最多输入 ${limit} 个字符。`;
  // Unicode 控制字符和换行分隔符只允许以首尾空白出现。
  if (/[\p{Cc}\p{Zl}\p{Zp}]/u.test(trimmed)) return "请输入单行文本。";
  return undefined;
}
