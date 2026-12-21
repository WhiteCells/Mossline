import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-matcha/fonts.css'
import './styles/index.css'

import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link } from 'react-router-dom'
import { LinkProvider } from '@astryxdesign/core/Link'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import zhCN from '@astryxdesign/core/locales/zh-CN.generated.js'
import { adminBase, adminPath } from './shared/sections'

const root = document.getElementById('root')
if (!root) throw new Error('缺少 React 应用挂载节点 #root')

// 跨区使用普通链接，进入页面时只加载当前路由需要的布局、主题和样式
const isAdmin = adminPath.test(window.location.pathname)
const App = lazy(
  isAdmin
    ? () => import('./app/admin/AdminApp')
    : () => import('./app/site/SiteApp'),
)

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={isAdmin ? adminBase : '/'}>
      <InternationalizationProvider locale="zh-CN" messages={{ 'zh-CN': zhCN }}>
        <LinkProvider component={Link}>
          <Suspense fallback={null}>
            <App />
          </Suspense>
        </LinkProvider>
      </InternationalizationProvider>
    </BrowserRouter>
  </StrictMode>,
)
