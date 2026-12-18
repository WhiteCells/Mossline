import {
  Suspense,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  LogOut,
  Moon,
  Sun,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button as AstryxButton } from "@astryxdesign/core/Button";
import {
  BreadcrumbItem as AstryxBreadcrumbItem,
  Breadcrumbs,
} from "@astryxdesign/core/Breadcrumbs";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import {
  SideNav,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TopNav, TopNavHeading } from "@astryxdesign/core/TopNav";
import { VStack } from "@astryxdesign/core/VStack";
import { useAdminTheme } from "../../shared/hooks/useAdminTheme";
import { Button, LoadingState } from "../../shared/ui";
import { publicHomeUrl } from "../../shared/utils/publicSite";

export type SystemStatus = "operational" | "degraded" | "offline";
export type { ThemeMode } from "../../shared/hooks/useAdminTheme";

export interface AdminNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: string | number;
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
  systemStatus?: SystemStatus;
  systemStatusText?: string;
  notificationCount?: number;
  onNotificationsClick?: () => void;
  onLogout: () => void | Promise<void>;
  brandName?: string;
  brandSubtitle?: string;
  brandMark?: ReactNode;
  children?: ReactNode;
  headerActions?: ReactNode;
  profilePath?: string;
}

const statusContent: Record<
  SystemStatus,
  { label: string; variant: "success" | "warning" | "error" }
> = {
  operational: { label: "系统运行正常", variant: "success" },
  degraded: { label: "部分服务异常", variant: "warning" },
  offline: { label: "服务不可用", variant: "error" },
};

function isItemActive(pathname: string, item: AdminNavItem) {
  if (item.end || item.to === "/") return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function AdminLayout({
  navigation,
  user,
  systemStatus = "operational",
  systemStatusText,
  notificationCount = 0,
  onNotificationsClick,
  onLogout,
  brandName = "Mossline",
  brandSubtitle = "后台",
  brandMark,
  children,
  headerActions,
  profilePath,
}: AdminLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const compact = useMediaQuery("(max-width: 40rem)");
  const { theme, toggleTheme } = useAdminTheme();
  const location = useLocation();
  const contentRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  const pageName =
    navigation
      .flatMap((group) => group.items)
      .find((item) => isItemActive(location.pathname, item))?.label ??
    "内容管理";
  const currentStatus = statusContent[systemStatus];
  const statusLabel = systemStatusText ?? currentStatus.label;

  useLayoutEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    contentRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  const handleLogout = () => {
    try {
      void Promise.resolve(onLogout()).catch(() => undefined);
    } catch {
      // 注销错误由调用方处理，布局组件不重复提示
    }
  };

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
      footer={
        <HStack
          gap={2}
          align="center"
          justify={collapsed ? "center" : "start"}
          padding={2}
        >
          <StatusDot
            variant={currentStatus.variant}
            label={statusLabel}
            tooltip={collapsed ? statusLabel : undefined}
          />
          {!collapsed && <Text type="supporting">{statusLabel}</Text>}
        </HStack>
      }
    >
      {navigation.map((group, groupIndex) => (
        <SideNavSection
          key={group.label ?? groupIndex}
          title={group.label ?? "总览"}
          isHeaderHidden={!group.label}
        >
          {group.items.map((item) => {
            const IconComponent = item.icon;
            return (
              <SideNavItem
                key={item.to}
                label={item.label}
                icon={<IconComponent aria-hidden="true" />}
                href={item.to}
                as={Link}
                isSelected={isItemActive(location.pathname, item)}
                endContent={
                  item.badge !== undefined ? (
                    <Badge label={item.badge} variant="neutral" />
                  ) : undefined
                }
              />
            );
          })}
        </SideNavSection>
      ))}
    </SideNav>
  );

  const topNav = (
    <TopNav
      label="管理端顶部导航"
      heading={
        <TopNavHeading
          logo={brandMark}
          logoLabel={brandName}
          heading={brandName}
          headingHref="/"
          as={Link}
        />
      }
      startContent={
        <Breadcrumbs variant="supporting" label="当前位置">
          <AstryxBreadcrumbItem href="/" as={Link}>
            {brandSubtitle}
          </AstryxBreadcrumbItem>
          <AstryxBreadcrumbItem isCurrent>{pageName}</AstryxBreadcrumbItem>
        </Breadcrumbs>
      }
      endContent={
        <HStack gap={1} align="center">
          {headerActions}
          {onNotificationsClick && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={
                notificationCount > 0
                  ? `${notificationCount} 条未读通知`
                  : "通知"
              }
              title={
                notificationCount > 0
                  ? `${notificationCount} 条未读通知`
                  : "通知"
              }
              onClick={onNotificationsClick}
            >
              <Bell aria-hidden="true" />
            </Button>
          )}
          <AstryxButton
            label="查看站点"
            isIconOnly={compact}
            variant="ghost"
            size="sm"
            href={publicHomeUrl()}
            as="a"
            target="_blank"
            rel="noreferrer"
            icon={<ArrowUpRight aria-hidden="true" />}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={theme === "dark" ? "切换至浅色主题" : "切换至深色主题"}
            title={theme === "dark" ? "浅色主题" : "深色主题"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <Sun aria-hidden="true" />
            ) : (
              <Moon aria-hidden="true" />
            )}
          </Button>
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
              ...(profilePath
                ? [
                    {
                      label: "个人资料",
                      icon: <UserRound aria-hidden="true" />,
                      href: profilePath,
                    },
                  ]
                : []),
              {
                label: "退出登录",
                icon: <LogOut aria-hidden="true" />,
                variant: "destructive" as const,
                onClick: handleLogout,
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
        <Suspense fallback={<LoadingState label="正在加载管理模块…" />}>
          <VStack key={location.pathname} gap={4} className="route-content">
            {children ?? <Outlet />}
          </VStack>
        </Suspense>
      </VStack>
    </AppShell>
  );
}
