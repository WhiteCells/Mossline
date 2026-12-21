import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { MarkdownPre } from "../../../../frontend/MarkdownPre";
import { AttachmentImage } from "./AttachmentImage";

const markdownSchema: typeof defaultSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [
      ...(defaultSchema.attributes?.code ?? []),
      ["className", /^language-./, "math-inline", "math-display"],
    ],
  },
};

// 保持渲染函数稳定，输入正文时无需反复挂载、请求未变更的图片。
const components: Components = {
  pre: MarkdownPre,
  a: ({ href, children, node: _node, ...props }) => {
    void _node;
    const external = Boolean(href && /^https?:\/\//i.test(href));
    return (
      <a
        {...props}
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  },
  img: ({ alt, node: _node, ...props }) => {
    void _node;
    return <AttachmentImage {...props} alt={alt ?? ""} loading="lazy" />;
  },
};

export const MarkdownPreview = memo(function MarkdownPreview({
  value,
}: {
  value: string;
}) {
  return (
    <article className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        // 先清理 Markdown，再由受信任的公式和代码高亮插件生成标记。
        rehypePlugins={[
          [rehypeSanitize, markdownSchema],
          rehypeKatex,
          [rehypeHighlight, { plainText: ["mermaid"] }],
        ]}
        components={components}
      >
        {value}
      </ReactMarkdown>
    </article>
  );
});
