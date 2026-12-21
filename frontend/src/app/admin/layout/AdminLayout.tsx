import { Suspense, useLayoutEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, LogOut, type LucideIcon } from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Avatar } from "@astryxdesign/core/Avatar";
import { LinkButton } from "../../../shared/ui/Button";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import {
  SideNav,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Text } from "@astryxdesign/core/Text";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import { VStack } from "@astryxdesign/core/VStack";
import { ThemeToggle } from "../../../shared/ui/ThemeToggle";
import { LoadingState } from "../../../shared/ui/States";
import { publicHomeUrl } from "../../../shared/utils/publicSite";

export interface AdminNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface AdminNavGroup {
  label?: string;
  items: AdminNavItem[];
}

export interface AdminUser {
  name: string;
  email?: string;
  role?: string;
  avatarUrl?: string;
}

export interface AdminLayoutProps {
  navigation: AdminNavGroup[];
  user: AdminUser;
  onLogout: () => Promise<void>;
  brandName?: string;
}

function isItemActive(pathname: string, item: AdminNavItem) {
  if (item.end || item.to === "/") return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function AdminLayout({
  navigation,
  user,
  onLogout,
  brandName,
}: AdminLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const compact = useMediaQuery("(max-width: 40rem)");
  const location = useLocation();
  const contentRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  useLayoutEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    contentRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  const nav = (
    <SideNav
      aria-label="管理后台导航"
      className="admin-side-nav"
      data-rail={collapsed ? "collapsed" : "expanded"}
      collapsible={{
        isCollapsed: collapsed,
        onCollapsedChange: setCollapsed,
        hasButton: true,
      }}
    >
      {navigation.map((group) => {
        const items = group.items.map((item) => {
          const IconComponent = item.icon;
          return (
            <SideNavItem
              key={item.to}
              label={item.label}
              icon={<IconComponent aria-hidden="true" size={18} />}
              href={item.to}
              as={Link}
              isSelected={isItemActive(location.pathname, item)}
            />
          );
        });
        return group.label ? (
          <SideNavSection key={group.label} title={group.label}>
            {items}
          </SideNavSection>
        ) : (
          items
        );
      })}
    </SideNav>
  );

  const topNav = (
    <TopNav
      label="管理端顶部导航"
      heading={
        brandName ? (
          <TopNavHeading heading={brandName} headingHref="/" as={Link} />
        ) : undefined
      }
      endContent={
        <HStack gap={1} align="center">
          <LinkButton
            size={compact ? "icon" : "sm"}
            variant="ghost"
            href={publicHomeUrl()}
            target="_blank"
            leftIcon={<ArrowUpRight aria-hidden="true" />}
          >
            查看站点
          </LinkButton>
          <ThemeToggle />
          <DropdownMenu
            button={{
              label: user.name,
              variant: "ghost",
              size: "sm",
              isIconOnly: compact,
              icon: (
                <Avatar
                  name={user.name}
                  src={user.avatarUrl}
                  size="sm"
                  tooltip={false}
                />
              ),
            }}
            hasChevron
            alignment="end"
            placement="below"
            menuWidth={230}
            header={
              <VStack gap={0.5} padding={2}>
                <Text type="body" weight="semibold">
                  {user.name}
                </Text>
                {user.role && (
                  <Text type="supporting" color="secondary">
                    {user.role}
                  </Text>
                )}
                {user.email && (
                  <Text type="supporting" color="secondary">
                    {user.email}
                  </Text>
                )}
              </VStack>
            }
            items={[
              {
                label: "退出登录",
                icon: <LogOut aria-hidden="true" />,
                variant: "destructive" as const,
                onClick: onLogout,
              },
            ]}
          />
        </HStack>
      }
    />
  );

  return (
    <AppShell
      topNav={topNav}
      sideNav={nav}
      height="auto"
      variant="section"
      contentPadding={0}
    >
      <VStack ref={contentRef} tabIndex={-1} className="admin-content">
        <Suspense fallback={<LoadingState />}>
          <VStack key={location.pathname} gap={4} className="route-content">
            <Outlet />
          </VStack>
        </Suspense>
      </VStack>
    </AppShell>
  );
}
