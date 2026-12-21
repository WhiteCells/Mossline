import {
  Children,
  isValidElement,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { Spinner } from '@astryxdesign/core/Spinner'
import { useTheme } from '@astryxdesign/core/theme'
import { renderMermaid, type DiagramImage } from './mermaid'

const Lightbox = lazy(() =>
  import('@astryxdesign/core/Lightbox').then(({ Lightbox }) => ({
    default: Lightbox,
  })),
)

export interface CodeBlockProps {
  code: ReactNode
  language?: string
  preProps: HTMLAttributes<HTMLPreElement>
}

/** 只处理 Mermaid 围栏代码块，普通代码和出错时的源码沿用各端原有的展示方式。 */
export function MarkdownPre({
  children,
  node: _node,
  CodeBlock,
  ...preProps
}: HTMLAttributes<HTMLPreElement> & {
  node?: unknown
  CodeBlock?: ComponentType<CodeBlockProps>
}) {
  void _node
  const code = Children.toArray(children).find((child) =>
    isValidElement<{ className?: string; children?: ReactNode }>(child),
  )
  const language = code?.props.className
    ?.split(/\s+/)
    .find((name) => name.startsWith('language-'))
    ?.slice('language-'.length)
  const fallback = CodeBlock ? (
    <CodeBlock code={children} language={language} preProps={preProps} />
  ) : (
    <pre {...preProps}>{children}</pre>
  )
  const source = code?.props.children
  if (language?.toLowerCase() !== 'mermaid' || typeof source !== 'string') {
    return fallback
  }
  return <MermaidDiagram source={source}>{fallback}</MermaidDiagram>
}

function MermaidDiagram({
  source,
  children,
}: {
  source: string
  children: ReactNode
}) {
  const theme = useTheme()
  const [diagram, setDiagram] = useState<DiagramImage | string>()
  const lastSource = useRef(source)
  useEffect(() => {
    let cancelled = false
    // 首次显示和切换主题直接绘制，编辑时合并连续输入。
    const delay = lastSource.current === source ? 0 : 120
    lastSource.current = source
    const timer = window.setTimeout(async () => {
      try {
        const result = await renderMermaid(source, theme)
        if (!cancelled) setDiagram(result)
      } catch {
        if (!cancelled) setDiagram('Mermaid 图表加载失败。')
      }
    }, delay)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [source, theme])

  return (
    <figure className="markdown-mermaid" aria-busy={!diagram}>
      {typeof diagram === 'string' ? (
        <>
          <figcaption role="status">{diagram}</figcaption>
          {children}
        </>
      ) : diagram ? (
        <DiagramView
          diagram={diagram}
          onError={() => setDiagram('Mermaid 图片显示失败。')}
        />
      ) : (
        <Spinner aria-label="正在绘制 Mermaid 图表" />
      )}
    </figure>
  )
}

function DiagramView({
  diagram,
  onError,
}: {
  diagram: DiagramImage
  onError: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className="markdown-mermaid__open"
        aria-label={`放大查看${diagram.alt}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <img {...diagram} onError={onError} />
      </button>
      {open && (
        <Suspense fallback={null}>
          <Lightbox
            className="markdown-mermaid__viewer"
            isOpen={open}
            onOpenChange={setOpen}
            media={diagram}
            hasZoom
          />
        </Suspense>
      )}
    </>
  )
}
