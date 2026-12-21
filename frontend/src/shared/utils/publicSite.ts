function articlePath(slug: string): string {
  return `/articles/${encodeURIComponent(slug)}`;
}

/** 拼接经过编码的公开文章路径，站点基址缺失或无效时返回相对路径 */
export function buildPublicArticleUrl(slug: string, baseUrl = ""): string {
  const path = articlePath(slug);
  const normalizedBase = baseUrl.trim();
  if (!normalizedBase) return path;

  try {
    return new URL(path, normalizedBase).toString();
  } catch {
    return path;
  }
}

export function publicHomeUrl(): string {
  const configuredBase = import.meta.env.VITE_PUBLIC_SITE_URL?.trim();
  return configuredBase || "/";
}

/** 解析公开文章地址，未配置外部站点时使用当前站点的相对路径 */
export function publicArticleUrl(slug: string): string {
  return buildPublicArticleUrl(slug, publicHomeUrl());
}
