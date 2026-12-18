export const defaultHomepageTitle = "Mossline";
export const defaultHomepageSubtitle = "个人博客，写生活与技术。";

export const homepageTextFields = [
  {
    field: "homepage_title",
    label: "首页标题",
    placeholder: defaultHomepageTitle,
    description: "留空时使用默认标题 Mossline。",
    limit: 80,
  },
  {
    field: "homepage_subtitle",
    label: "首页简介",
    placeholder: "输入显示在标题下方的简介",
    description: "留空时隐藏简介。",
    limit: 160,
  },
] as const;

type HomepageTextField = (typeof homepageTextFields)[number]["field"];
export type HomepageText = Record<HomepageTextField, string>;

/** 兼容未提供文案的接口响应，保留显式清空的简介。 */
export function normalizeHomepageText(
  data: Partial<HomepageText>,
): HomepageText {
  return {
    homepage_title: data.homepage_title?.trim() || defaultHomepageTitle,
    homepage_subtitle:
      data.homepage_subtitle?.trim() ?? defaultHomepageSubtitle,
  };
}

export function validateHomepageText(value: string, limit: number) {
  const trimmed = value.trim();
  if (Array.from(trimmed).length > limit) return `最多输入 ${limit} 个字符。`;
  // Unicode 控制字符和换行分隔符只允许以首尾空白出现。
  if (/[\p{Cc}\p{Zl}\p{Zp}]/u.test(trimmed)) return "请输入单行文本。";
  return undefined;
}
