import { useCallback, useEffect, useState } from 'react'
import { Route, useLocation, useNavigate } from 'react-router-dom'
import { Theme } from '@astryxdesign/core/theme'
import { mosslineTheme } from '../theme/mossline'
import { PageTransition } from './PageTransition'
import { Header } from './layout/Header'
import { SearchDialog } from '../features/posts/SearchDialog'
import { usePosts } from '../features/posts/usePosts'
import { useTheme } from '../shared/hooks/useTheme'
import { AboutPage } from '../features/about/AboutPage'
import { ArticleDetailPage } from '../features/posts/ArticleDetailPage'
import { ArticlesPage } from '../features/posts/ArticlesPage'
import { CategoriesPage } from '../features/categories/CategoriesPage'
import { FriendsPage } from '../features/friends/FriendsPage'
import { HomePage } from '../features/home/HomePage'
import { useAppearance } from '../features/home/useAppearance'
import { MomentsPage } from '../features/moments/MomentsPage'
import { NotFoundPage } from '../features/not-found/NotFoundPage'
import { TagsPage } from '../features/tags/TagsPage'

function App() {
  const { theme, toggleTheme } = useTheme()
  const resource = usePosts()
  const appearance = useAppearance()
  const siteTitle = appearance.homepage_title
  const location = useLocation()
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const searchQuery = new URLSearchParams(location.search).get('q') || ''

  useEffect(() => {
    document.title = siteTitle
  }, [siteTitle])

  const closeSearch = useCallback(() => setSearchOpen(false), [])

  const openSearch = useCallback(() => setSearchOpen(true), [])

  const search = (query: string) => {
    navigate(query ? `/articles?q=${encodeURIComponent(query)}` : '/articles')
  }

  return (
    <Theme theme={mosslineTheme} mode={theme}>
      <div className="app-shell">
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
            element={<HomePage resource={resource} appearance={appearance} />}
          />
          <Route
            path="/articles"
            element={
              <ArticlesPage
                resource={resource}
                searchQuery={searchQuery}
                onClearSearch={() => navigate('/articles')}
              />
            }
          />
          <Route path="/articles/:slug" element={<ArticleDetailPage />} />
          <Route
            path="/categories"
            element={<CategoriesPage resource={resource} />}
          />
          <Route path="/tags" element={<TagsPage resource={resource} />} />
          <Route path="/moments" element={<MomentsPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </PageTransition>
        <SearchDialog
          open={searchOpen}
          resource={resource}
          initialQuery={searchQuery}
          onClose={closeSearch}
          onSearch={search}
        />
      </div>
    </Theme>
  )
}

export default App
