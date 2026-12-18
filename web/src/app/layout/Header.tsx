import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { HStack } from '@astryxdesign/core/HStack'
import { VStack } from '@astryxdesign/core/VStack'
import { MobileNav } from '@astryxdesign/core/MobileNav'
import type { Theme } from '../../shared/hooks/useTheme'
import { Icon } from '../../shared/ui/Icon'

const adminUrl = import.meta.env.DEV
  ? `${window.location.protocol}//${window.location.hostname}:5174/admin/`
  : '/admin/'

const navigation = [
  ['首页', '/'],
  ['文章', '/articles'],
  ['分类', '/categories'],
  ['标签', '/tags'],
  ['动态', '/moments'],
  ['友链', '/friends'],
  ['关于', '/about'],
] as const

interface HeaderProps {
  siteTitle: string
  theme: Theme
  onThemeToggle: () => void
  searchOpen: boolean
  onSearch: () => void
}

export function Header({
  siteTitle,
  theme,
  onThemeToggle,
  onSearch,
  searchOpen,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const homeLinkLabel = `${siteTitle}，返回首页`

  useEffect(() => {
    if (menuOpen || searchOpen) return
    const shortcut = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        !event.isComposing
      ) {
        event.preventDefault()
        onSearch()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [menuOpen, onSearch, searchOpen])

  const isActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(path)

  return (
    <>
      <header className="site-header">
        <HStack gap={3} align="center" className="header-inner section-shell">
          <Link
            className="brand"
            to="/"
            aria-label={homeLinkLabel}
            title={siteTitle}
          >
            <Text
              type="large"
              weight="semibold"
              className="wordmark"
              maxLines={1}
              hasTruncateTooltip={false}
            >
              {siteTitle}
            </Text>
          </Link>

          <nav className="desktop-nav" aria-label="主导航">
            {navigation.map(([label, path]) => (
              <NavLink
                key={path}
                className={({ isActive: active }) =>
                  `nav-link ${active ? 'is-active' : ''}`
                }
                to={path}
                end={path === '/'}
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <HStack gap={0.5} align="center" className="header-actions">
            <Button
              label="搜索文章"
              isIconOnly
              variant="ghost"
              icon={<Icon name="search" size={21} />}
              tooltip="搜索文章 (Ctrl / ⌘ K)"
              className="site-icon-button"
              onClick={onSearch}
            />
            <Button
              label={theme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
              isIconOnly
              variant="ghost"
              icon={
                <Icon name={theme === 'light' ? 'moon' : 'sun'} size={21} />
              }
              tooltip={theme === 'light' ? '深色主题' : '浅色主题'}
              className="site-icon-button"
              onClick={onThemeToggle}
            />
            <Button
              label="登录管理端"
              isIconOnly
              variant="ghost"
              href={adminUrl}
              as="a"
              icon={<Icon name="user" size={21} />}
              tooltip="登录管理端"
              className="site-icon-button login-button"
            />
            <Button
              label={menuOpen ? '关闭导航菜单' : '打开导航菜单'}
              isIconOnly
              variant="ghost"
              icon={<Icon name="menu" size={22} />}
              className="site-icon-button menu-button"
              onClick={() => setMenuOpen(true)}
            />
          </HStack>
        </HStack>
      </header>

      <MobileNav
        isOpen={menuOpen}
        onOpenChange={setMenuOpen}
        label="移动端导航"
        width={288}
        header={
          <Link
            className="brand mobile-nav-brand"
            to="/"
            aria-label={homeLinkLabel}
            title={siteTitle}
            onClick={() => setMenuOpen(false)}
          >
            <Text
              type="large"
              weight="semibold"
              className="wordmark"
              maxLines={2}
              hasTruncateTooltip={false}
            >
              {siteTitle}
            </Text>
          </Link>
        }
      >
        <VStack gap={1} className="mobile-nav-content">
          {navigation.map(([label, path]) => (
            <Button
              key={path}
              label={label}
              href={path}
              as={Link}
              variant={isActive(path) ? 'secondary' : 'ghost'}
              aria-current={isActive(path) ? 'page' : undefined}
              size="lg"
              width="100%"
              onClick={() => setMenuOpen(false)}
            />
          ))}
          <Button
            label="登录管理端"
            href={adminUrl}
            as="a"
            variant="secondary"
            size="lg"
            width="100%"
            icon={<Icon name="user" size={17} />}
          />
        </VStack>
      </MobileNav>
    </>
  )
}
