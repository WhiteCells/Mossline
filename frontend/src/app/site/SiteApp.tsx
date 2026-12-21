import '../../theme/site/mossline.css'
import './styles/index.css'

import { lazy, useCallback, useState } from 'react'
import { Route, useLocation, useNavigate } from 'react-router-dom'
import { VStack } from '@astryxdesign/core/VStack'
import { Theme } from '@astryxdesign/core/theme'
import { mosslineTheme } from '../../theme/site/mossline.js'
import { PageTransition } from './PageTransition'
import { Header } from './layout/Header'
import { SearchDialog } from '../../features/posts/site/SearchDialog'
import { usePosts } from '../../features/posts/site/usePosts'
import { useTheme } from '../../shared/hooks/useTheme'
import { LoadingState } from '../../shared/ui/AsyncState'
import { ArticlesPage } from '../../features/posts/site/ArticlesPage'
import { GroupedPostsPage } from '../../features/posts/site/GroupedPostsPage'
import { FriendsPage } from '../../features/friends/site/FriendsPage'
import { HomePage } from '../../features/home/HomePage'
import { useAppearance } from '../../features/appearance/site/useAppearance'
import { NotFoundPage } from '../../features/not-found/NotFoundPage'

// 仅在需要正文渲染的页面加载 Markdown、公式和语法高亮。
const AboutPage = lazy(() =>
  import('../../features/about/site/AboutPage').then(({ AboutPage }) => ({
    default: AboutPage,
  })),
)
const ArticleDetailPage = lazy(() =>
  import('../../features/posts/site/ArticleDetailPage').then(
    ({ ArticleDetailPage }) => ({ default: ArticleDetailPage }),
  ),
)
const MomentsPage = lazy(() =>
  import('../../features/moments/site/MomentsPage').then(({ MomentsPage }) => ({
    default: MomentsPage,
  })),
)

export default function SiteApp() {
  const { theme, toggleTheme } = useTheme()
  const appearance = useAppearance()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const { archive, home } = usePosts(searchOpen)
  const searchQuery = new URLSearchParams(location.search).get('q') || ''

  const closeSearch = useCallback(() => setSearchOpen(false), [])

  const openSearch = useCallback(() => setSearchOpen(true), [])

  const siteTitle = appearance?.homepage_title
  const search = (query: string) => {
    navigate(query ? `/articles?q=${encodeURIComponent(query)}` : '/articles')
  }

  return (
    <Theme theme={mosslineTheme} mode={theme}>
      {siteTitle && <title>{siteTitle}</title>}
      {appearance?.homepage_subtitle && (
        <meta name="description" content={appearance.homepage_subtitle} />
      )}
      <VStack gap={0} className="app-shell">
        <a href="#main-content" className="skip-link">
          跳到主要内容
        </a>
        <Header
          siteTitle={siteTitle}
          theme={theme}
          onThemeToggle={toggleTheme}
          onSearch={openSearch}
          searchOpen={searchOpen}
        />
        <PageTransition>
          <Route
            path="/"
            element={
              appearance ? (
                <HomePage resource={home} appearance={appearance} />
              ) : (
                <LoadingState />
              )
            }
          />
          <Route
            path="/articles"
            element={
              <ArticlesPage
                resource={archive}
                searchQuery={searchQuery}
                onClearSearch={() => navigate('/articles')}
              />
            }
          />
          <Route path="/articles/:slug" element={<ArticleDetailPage />} />
          <Route
            path="/categories"
            element={<GroupedPostsPage resource={archive} groupBy="category" />}
          />
          <Route
            path="/tags"
            element={<GroupedPostsPage resource={archive} groupBy="tag" />}
          />
          <Route path="/moments" element={<MomentsPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route
            path="/about"
            element={
              siteTitle ? <AboutPage siteTitle={siteTitle} /> : <LoadingState />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </PageTransition>
        <SearchDialog
          open={searchOpen}
          resource={archive}
          initialQuery={searchQuery}
          onClose={closeSearch}
          onSearch={search}
        />
      </VStack>
    </Theme>
  )
}
