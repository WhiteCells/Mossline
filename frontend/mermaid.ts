import type { UseThemeReturn } from '@astryxdesign/core/theme'

export interface DiagramImage {
  src: string
  alt: string
  width: number
  height: number
}

/** 每张图单独应用主题，预览和正文都不改动 Mermaid 的全局配置。 */
export async function renderMermaid(
  source: string,
  { mode, token }: Pick<UseThemeReturn, 'mode' | 'token'>,
): Promise<DiagramImage | string> {
  const { render, MermaidError } = await import('mermaid')
  const colors = ['success', 'info', 'warning', 'error']
  try {
    const { svg, width, height } = await render('diagram', source, {
      config: {
        securityLevel: 'stricter',
        output: { cssVariables: false },
        theme: mode === 'dark' ? 'dark' : 'default',
        themeVariables: {
          background: token('--color-background-surface'),
          textColor: token('--color-text-primary'),
          mainBkg: token('--color-success-muted'),
          nodeBorder: token('--color-success'),
          nodeTextColor: token('--color-text-primary'),
          lineColor: token('--color-text-secondary'),
          edgeLabelBackground: token('--color-background-surface'),
          borderColorArray: colors.map((name) => token(`--color-${name}`)),
          bkgColorArray: colors.map((name) => token(`--color-${name}-muted`)),
          dropShadow: 'none',
        },
      },
    })
    // 每个 SVG 都有独立的图片文档，图中的样式和 ID 不会影响正文或其他图表。
    return {
      src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
      alt: source.match(/^\s*accTitle:\s*(.+)$/im)?.[1] ?? 'Mermaid 图表',
      width: Math.ceil(width),
      height: Math.ceil(height),
    }
  } catch (error) {
    if (error instanceof MermaidError) {
      if (error.code === 'UNSUPPORTED_DIAGRAM')
        return '无法识别 Mermaid 图表类型。'
      if (error.code === 'LIMIT') return 'Mermaid 图表过大，请拆分后重试。'
      if (error.line) return `Mermaid 第 ${error.line} 行有误，请检查语法。`
    }
    throw error
  }
}
