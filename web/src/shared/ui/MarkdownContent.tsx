import {
  Children,
  isValidElement,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { Icon } from './Icon'
import 'katex/dist/katex.min.css'

const markdownSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [
      ...(defaultSchema.attributes?.code || []),
      ['className', /^language-./, 'math-inline', 'math-display'],
    ],
    span: [...(defaultSchema.attributes?.span || []), ['className', /^hljs-/]],
  },
}

interface MarkdownContentProps {
  children?: string | null
}

const codeLanguageNames: Record<string, string> = {
  bash: 'Bash',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  cs: 'C#',
  css: 'CSS',
  diff: 'Diff',
  dockerfile: 'Dockerfile',
  go: 'Go',
  graphql: 'GraphQL',
  html: 'HTML',
  java: 'Java',
  js: 'JavaScript',
  javascript: 'JavaScript',
  json: 'JSON',
  jsx: 'JSX',
  kotlin: 'Kotlin',
  md: 'Markdown',
  markdown: 'Markdown',
  plaintext: 'Text',
  py: 'Python',
  python: 'Python',
  python3: 'Python',
  rb: 'Ruby',
  rs: 'Rust',
  sh: 'Shell',
  shell: 'Shell',
  shellscript: 'Shell',
  sql: 'SQL',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  text: 'Text',
  txt: 'Text',
  typescriptreact: 'TSX',
  xml: 'XML',
  yaml: 'YAML',
  yml: 'YAML',
}

function displayCodeLanguage(language: string | undefined) {
  if (!language) return undefined
  const normalizedLanguage = language.trim().toLowerCase()
  return (
    codeLanguageNames[normalizedLanguage] ||
    language
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  )
}

function getTextContent(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(getTextContent).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getTextContent(node.props.children)
  }
  return ''
}

async function copyTextToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.append(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()

  if (!copied) throw new Error('Clipboard copy failed')
}

function MarkdownCodeBlock({
  code,
  language,
  preProps,
}: {
  code: ReactNode
  language?: string
  preProps: HTMLAttributes<HTMLPreElement>
}) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )

  async function handleCopy() {
    try {
      await copyTextToClipboard(getTextContent(code))
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    window.setTimeout(() => setCopyState('idle'), 1800)
  }

  const copyLabel =
    copyState === 'copied'
      ? '已复制'
      : copyState === 'failed'
        ? '复制失败'
        : '复制'

  return (
    <figure className="markdown-code-block hljs">
      <figcaption className="markdown-code-block__header">
        {language ? (
          <span className="markdown-code-block__language">{language}</span>
        ) : (
          <span />
        )}
        <button
          className="markdown-code-block__copy"
          type="button"
          onClick={handleCopy}
          aria-label={copyLabel}
          title={copyLabel}
        >
          <Icon name={copyState === 'copied' ? 'check' : 'copy'} size="1rem" />
          <span>{copyLabel}</span>
        </button>
      </figcaption>
      <pre {...preProps}>{code}</pre>
    </figure>
  )
}

/** 清理用户内容后渲染 KaTeX 和高亮语法标记，保留安全的语言与 token 类名 */
export function MarkdownContent({ children }: MarkdownContentProps) {
  return (
    <article className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          [rehypeSanitize, markdownSchema],
          rehypeKatex,
          rehypeHighlight,
        ]}
        components={{
          pre: ({ children: code, node: _node, ...props }) => {
            void _node
            const codeElement = Children.toArray(code).find(isValidElement) as
              | ReactElement<{ className?: string }>
              | undefined
            const languageClass = codeElement?.props.className
              ?.split(/\s+/)
              .find((className) => className.startsWith('language-'))
            const language = displayCodeLanguage(
              languageClass?.slice('language-'.length),
            )

            return (
              <MarkdownCodeBlock
                code={code}
                language={language}
                preProps={props}
              />
            )
          },
          a: ({ href, children: label }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noreferrer' : undefined}
            >
              {label}
            </a>
          ),
          img: ({ alt, ...props }) => (
            <img {...props} alt={alt || ''} loading="lazy" />
          ),
        }}
      >
        {children || ''}
      </ReactMarkdown>
    </article>
  )
}
