export interface ThemeOptions {
  storageKey: string
  base: string
}

export const webTheme = { storageKey: 'mossline-theme', base: '/' }
export const adminTheme = {
  storageKey: 'mossline-admin-theme',
  base: '/admin/',
}

/** 首屏画布与生成的主题共用配色，避免刷新时浏览器先绘制另一种底色 */
export const canvas: [string, string] = ['#f3eee4', '#1c1c1c']

const body = {
  family: 'DM Sans',
  fallbacks:
    '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
}

export const journalHeading = {
  family: 'Georgia',
  fallbacks: '"Noto Serif CJK SC", "Songti SC", "Times New Roman", serif',
}

const typography = {
  scale: { base: 15, ratio: 1.18 },
  body,
  heading: body,
  code: {
    family: 'JetBrains Mono',
    fallbacks: '"SF Mono", Menlo, Monaco, Consolas, monospace',
  },
}

const fieldFocus = {
  ':not([data-status]):focus-within': {
    borderColor: 'var(--color-field-focus)',
    boxShadow: 'var(--shadow-field-focus)',
  },
  ':is([data-status]):focus-within': {
    boxShadow: 'inset 0 0 0 var(--border-width) var(--color-field-focus)',
  },
}

export const brand = {
  name: 'mossline',
  typography,
  radius: { base: 4, multiplier: 1 },
  motion: { fast: 140, medium: 320, slow: 720, ratio: 0.75 },
  components: {
    'text-input': { base: fieldFocus },
    button: {
      base: { borderRadius: 'var(--radius-element)' },
      'variant:primary': {
        '--color-accent': 'var(--color-primary-action)',
      },
    },
    'app-shell': {
      'variant:section': { backgroundColor: 'var(--color-background-body)' },
    },
    card: {
      'variant:muted': {
        '--color-text-primary': 'inherit',
        '--color-text-secondary': 'inherit',
      },
      'variant:gray': { '--color-text-secondary': 'inherit' },
      'variant:pink': { '--color-text-secondary': 'inherit' },
    },
    icon: {
      'size:md': { width: '1.125rem', height: '1.125rem' },
      'size:lg': { width: '1.25rem', height: '1.25rem' },
    },
  },
  localTokens: {
    '--font-family-journal': `${journalHeading.family}, ${journalHeading.fallbacks}`,
    '--color-text-hover': ['#514941', '#ededed'],
    '--color-primary-action': ['#335744', '#dedede'],
    '--color-field-focus':
      'color-mix(in srgb, var(--color-border-control) 85%, var(--color-text-primary))',
    '--shadow-field-focus':
      'inset 0 0 0 var(--border-width) color-mix(in srgb, var(--color-field-focus) 24%, transparent)',
    '--color-editor-focus':
      'color-mix(in srgb, var(--color-field-focus) 80%, var(--color-background-surface))',
  } satisfies Record<string, string | [string, string]>,
  tokens: {
    // 间距单位为 5/16 rem，随系统字体缩放。
    '--spacing-0-5': '0.15625rem',
    '--spacing-1': '0.3125rem',
    '--spacing-1-5': '0.46875rem',
    '--spacing-2': '0.625rem',
    '--spacing-3': '0.9375rem',
    '--spacing-4': '1.25rem',
    '--spacing-5': '1.5625rem',
    '--spacing-6': '1.875rem',
    '--spacing-7': '2.1875rem',
    '--spacing-8': '2.5rem',
    '--spacing-9': '2.8125rem',
    '--spacing-10': '3.125rem',
    '--spacing-11': '3.4375rem',
    '--spacing-12': '3.75rem',
    '--size-element-sm': '2rem',
    '--size-element-md': '2.25rem',
    '--size-element-lg': '2.5rem',
    '--radius-element': '0.25rem',
    '--radius-container': '0.375rem',
    '--radius-page': '0.5rem',

    // 普通交互使用暖灰，品牌绿仅分配给主操作按钮。
    '--color-accent': ['#63574b', '#dedede'],
    '--color-accent-muted': ['#55483b18', '#ffffff1f'],
    '--color-neutral': ['#55483b12', '#ffffff14'],
    '--color-on-accent': ['#faf7f0', '#1c1c1c'],
    '--color-on-light': '#302d29',
    '--color-on-dark': '#faf7f0',
    '--color-text-accent': ['#63574b', '#ededed'],
    '--color-icon-accent': 'var(--color-accent)',

    '--color-background-body': canvas,
    '--color-background-surface': ['#f8f4ec', '#242424'],
    '--color-background-card': 'var(--color-background-surface)',
    '--color-background-popover': ['#faf7f0', '#343434'],
    '--color-background-muted': ['#ebe4d8', '#2c2c2c'],
    '--color-background-inverted': ['#63574b', '#e9e9e9'],

    '--color-text-primary': ['#302d29', '#e9e9e9'],
    '--color-text-secondary': ['#635d54', '#b8b8b8'],
    '--color-text-disabled': ['#91887c', '#878787'],
    '--color-icon-primary': 'var(--color-text-primary)',
    '--color-icon-secondary': 'var(--color-text-secondary)',
    '--color-icon-disabled': 'var(--color-text-disabled)',

    '--color-border': ['#dcd4c7', '#363636'],
    '--color-border-emphasized': ['#cbc1b1', '#494949'],
    '--color-border-control': ['#837b70', '#808080'],
    '--color-skeleton': ['#e6decf', '#323232'],
    '--color-track': 'var(--color-border)',
    '--color-shadow': ['rgba(35, 34, 29, 0.12)', 'rgba(0, 0, 0, 0.26)'],
    '--color-tint-hover': ['#000000', '#ffffff'],

    '--color-overlay': ['rgba(28, 29, 28, 0.34)', 'rgba(0, 0, 0, 0.65)'],
    '--color-overlay-hover': ['#55483b12', '#ffffff1a'],
    '--color-overlay-pressed': ['#55483b20', '#ffffff29'],

    '--color-background-gray': 'var(--color-neutral)',
    '--color-border-gray': 'var(--color-border-control)',
    '--color-text-gray': 'var(--color-text-secondary)',
    '--color-icon-gray': 'var(--color-icon-secondary)',
    // 兼容组件库的命名色，统一回落到中性灰。
    '--color-background-pink': 'var(--color-background-gray)',
    '--color-border-pink': 'var(--color-border-gray)',
    '--color-text-pink': 'var(--color-text-gray)',
    '--color-icon-pink': 'var(--color-icon-gray)',
    '--color-syntax-background': 'var(--color-background-muted)',
    '--color-syntax-comment': ['#5a6b2a', '#9a9a9a'],

    '--color-success': ['#53735a', '#a4c59f'],
    '--color-on-success': ['#ffffff', '#1b2a20'],
    '--color-success-muted': ['#e8eee2', '#33473f'],
    '--color-text-success': ['#3d6146', '#a4c59f'],
    '--color-on-success-muted': ['#3d6146', '#a4c59f'],

    '--color-warning': ['#95611f', '#e0b97c'],
    '--color-on-warning': ['#ffffff', '#352b21'],
    '--color-warning-muted': ['#f8efdf', '#473b2d'],
    '--color-text-warning': ['#7a5319', '#e0b97c'],
    '--color-on-warning-muted': ['#7a5319', '#e0b97c'],

    '--color-error': ['#ad4029', '#ffa184'],
    '--color-on-error': ['#ffffff', '#361e17'],
    '--color-error-muted': ['#f9eae2', '#49362f'],
    '--color-text-error': ['#963521', '#ffa184'],
    '--color-on-error-muted': ['#963521', '#ffa184'],

    '--color-info': ['#4c7190', '#9fbdd7'],
    '--color-on-info': ['#ffffff', '#1f2d3a'],
    '--color-info-muted': ['#e9eff5', '#344759'],
    '--color-text-info': ['#3e647f', '#9fbdd7'],
    '--color-on-info-muted': ['#3e647f', '#9fbdd7'],

    '--focus-outline-color': 'var(--color-accent)',
    '--shadow-inset-hover': 'inset 0 0 0 2px var(--color-accent-muted)',
    '--shadow-inset-selected': 'inset 0 0 0 2px var(--color-accent)',
    '--shadow-low': [
      '0 3px 14px rgba(35, 34, 29, 0.05)',
      '0 3px 14px rgba(0, 0, 0, 0.16)',
    ],
    '--shadow-med': [
      '0 8px 26px rgba(35, 34, 29, 0.09)',
      '0 8px 26px rgba(0, 0, 0, 0.22)',
    ],
    '--shadow-high': [
      '0 18px 48px rgba(35, 34, 29, 0.14)',
      '0 18px 48px rgba(0, 0, 0, 0.32)',
    ],
  } satisfies Record<string, string | [string, string]>,
}
