/** 仅同源上传目录可以携带会话。必须先规范化 URL，避免路径跳转和协议相对地址。 */
export function localAttachmentURL(src: string, base: string): string | null {
  try {
    const url = new URL(src, base);
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.origin === new URL(base).origin &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith("/uploads/")
    ) {
      return url.href;
    }
  } catch {
    // 编辑图片地址时可能尚未输入完整 URL。
  }
  return null;
}
