import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link } from 'react-router-dom'
import { LinkProvider } from '@astryxdesign/core/Link'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import zhCN from '@astryxdesign/core/locales/zh-CN.generated.js'
import App from './app/App'
import { initializeTheme } from './shared/hooks/useTheme'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-matcha/fonts.css'
import './theme/mossline.css'
import './app/styles/index.css'

initializeTheme()

const root = document.getElementById('root')
if (!root) throw new Error('缺少 React 应用挂载节点 #root')

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <InternationalizationProvider locale="zh-CN" messages={{ 'zh-CN': zhCN }}>
        <LinkProvider component={Link}>
          <App />
        </LinkProvider>
      </InternationalizationProvider>
    </BrowserRouter>
  </StrictMode>,
)
