import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { HStack } from '@astryxdesign/core/HStack'
import { VStack } from '@astryxdesign/core/VStack'
import { MobileNav } from '@astryxdesign/core/MobileNav'
import { useMediaQuery } from '@astryxdesign/core/hooks'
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
  siteTitle?: string
  theme: Theme
  onThemeToggle: () => void
  searchOpen: boolean
  onSearch: () => void
}

function SiteBrand({
  title,
  onClick,
}: {
  title: string
  onClick?: () => void
}) {
  return (
    <Link
      className="brand"
      to="/"
      aria-label={`${title}，返回首页`}
      title={title}
      onClick={onClick}
    >
      <Text
        type="large"
        className="wordmark"
        maxLines={onClick ? 2 : 1}
        hasTruncateTooltip={false}
      >
        {title}
      </Text>
    </Link>
  )
}

function MobileMenu({ siteTitle }: { siteTitle?: string }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const close = () => setOpen(false)
  return (
    <>
      <Button
        label="打开导航菜单"
        aria-expanded={open}
        isIconOnly
        variant="ghost"
        icon={<Icon name="menu" size={22} />}
        onClick={() => setOpen(true)}
      />
      {open && (
        <MobileNav
          isOpen
          onOpenChange={setOpen}
          label="移动端导航"
          width={288}
          header={siteTitle && <SiteBrand title={siteTitle} onClick={close} />}
        >
          <VStack gap={1} className="mobile-nav-content">
            {navigation.map(([label, path]) => {
              const active =
                pathname === path || pathname.startsWith(`${path}/`)
              return (
                <Button
                  key={path}
                  label={label}
                  href={path}
                  as={Link}
                  variant={active ? 'secondary' : 'ghost'}
                  aria-current={active ? 'page' : undefined}
                  size="lg"
                  width="100%"
                  onClick={close}
                />
              )
            })}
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
      )}
    </>
  )
}

export function Header({
  siteTitle,
  theme,
  onThemeToggle,
  onSearch,
  searchOpen,
}: HeaderProps) {
  const mobile = useMediaQuery('(max-width: 50rem)')

  useEffect(() => {
    if (searchOpen) return
    const shortcut = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k' &&
        !event.isComposing &&
        !(event.target instanceof Element && event.target.closest('dialog'))
      ) {
        event.preventDefault()
        onSearch()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [onSearch, searchOpen])

  return (
    <header className="site-header">
      <HStack
        gap={mobile ? 3 : 6}
        align="center"
        className="header-inner section-shell"
      >
        {/* 站名与桌面导航同时就位，避免配置返回时移动导航链接。 */}
        {siteTitle && <SiteBrand title={siteTitle} />}
        {siteTitle && !mobile && (
          <nav className="desktop-nav" aria-label="主导航">
            {navigation.map(([label, path]) => (
              <NavLink
                key={path}
                className="nav-link"
                to={path}
                end={path === '/'}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}
        <HStack gap={0.5} align="center" className="header-actions">
          <Button
            label="搜索文章"
            isIconOnly
            variant="ghost"
            icon={<Icon name="search" size={21} />}
            tooltip="搜索文章 (Ctrl / ⌘ K)"
            onClick={onSearch}
          />
          <Button
            label={theme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
            isIconOnly
            variant="ghost"
            icon={<Icon name={theme === 'light' ? 'moon' : 'sun'} size={21} />}
            tooltip={theme === 'light' ? '深色主题' : '浅色主题'}
            onClick={onThemeToggle}
          />
          {mobile ? (
            <MobileMenu siteTitle={siteTitle} />
          ) : (
            <Button
              label="登录管理端"
              isIconOnly
              variant="ghost"
              href={adminUrl}
              as="a"
              icon={<Icon name="user" size={21} />}
              tooltip="登录管理端"
            />
          )}
        </HStack>
      </HStack>
    </header>
  )
}
