import { useAuth } from "../auth/AuthContext";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { queryKeys } from "../../shared/api/admin/query";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "../../shared/ui/PageHeader";
import { LinkButton } from "../../shared/ui/Button";
import { ErrorState, LoadingState } from "../../shared/ui/States";
import { apiClient } from "../../shared/api/admin/client";
import { formatBytes, formatDate } from "../../shared/utils/format";
import { messageFromError } from "../../shared/utils/normalize";
import type { DashboardData } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/admin/paths";
import { StatusBadge } from "../../shared/content/status";

const stats = [
  { key: "posts", label: "文章", href: "/posts" },
  { key: "moments", label: "动态", href: "/moments" },
  { key: "attachments", label: "附件", href: "/attachments" },
  { key: "categories", label: "分类", href: "/categories" },
  { key: "tags", label: "标签", href: "/tags" },
  { key: "users", label: "用户", href: "/users" },
] as const;

function DashboardSection({
  title,
  link,
  children,
}: {
  title: string;
  link?: { to: string; label: string };
  children: ReactNode;
}) {
  return (
    <VStack as="section" gap={3} className="dashboard-section">
      <HStack justify="between" align="center" gap={2}>
        <Heading level={2}>{title}</Heading>
        {link && (
          <TextLink as={Link} href={link.to} type="supporting">
            {link.label} ↗
          </TextLink>
        )}
      </HStack>
      {children}
    </VStack>
  );
}

function formatUptime(seconds: number) {
  if (seconds < 60) return `${seconds} 秒`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟`;
  return `${Math.floor(seconds / 3600)} 小时 ${Math.floor((seconds % 3600) / 60)} 分钟`;
}

export function DashboardPage() {
  const { isAdmin } = useAuth();
  const query = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) =>
      apiClient.get<DashboardData>(apiPaths.dashboard, { signal }),
    refetchInterval: 60_000,
  });

  const data = query.data;
  const system = data?.system;
  return (
    <>
      <PageHeader
        title="控制台"
        actions={
          <LinkButton to="/posts/new" leftIcon={<Plus aria-hidden="true" />}>
            新建文章
          </LinkButton>
        }
      />
      {query.isPending || (query.isFetching && !query.isFetchedAfterMount) ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          title="无法加载控制台"
          description={messageFromError(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : data ? (
        <>
          <section className="dashboard-stats" aria-label="站点统计">
            {stats
              .filter(({ key }) => key !== "users" || isAdmin)
              .map(({ key, label, href }) => (
                <Link className="dashboard-stat" to={href} key={key}>
                  <Text type="supporting" color="secondary">
                    {label}
                  </Text>
                  <Text className="dashboard-stat__value" weight="semibold">
                    {data.stats[key].toLocaleString()}
                  </Text>
                </Link>
              ))}
          </section>
          <section className="dashboard-grid" aria-label="站点活动">
            <VStack gap={5}>
              <DashboardSection
                title="近期文章"
                link={{ to: "/posts", label: "全部文章" }}
              >
                {data.recent_posts.length ? (
                  <List hasDividers density="compact" edge="flush">
                    {data.recent_posts.slice(0, 6).map((post) => (
                      <ListItem
                        key={post.id}
                        href={`/posts/${post.id}/edit`}
                        label={post.title}
                        description={[
                          typeof post.category === "string"
                            ? post.category
                            : post.category?.name,
                          post.updated_at && formatDate(post.updated_at),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                        endContent={<StatusBadge status={post.status} />}
                      />
                    ))}
                  </List>
                ) : (
                  <Text color="secondary">暂无文章。</Text>
                )}
              </DashboardSection>
              <DashboardSection title="最近操作">
                {data.recent_operations?.length ? (
                  <List hasDividers density="compact" edge="flush">
                    {data.recent_operations.map((item) => (
                      <ListItem
                        key={item.id}
                        label={item.action}
                        description={`${item.operator || "系统"} · ${formatDate(item.created_at)}`}
                      />
                    ))}
                  </List>
                ) : (
                  <Text color="secondary">暂无操作记录。</Text>
                )}
              </DashboardSection>
            </VStack>
            <VStack gap={5}>
              {system && (
                <DashboardSection
                  title="服务状态"
                  link={{ to: "/api-status", label: "查看详情" }}
                >
                  <MetadataList>
                    <MetadataListItem label="API">
                      <StatusBadge status={system.api} />
                    </MetadataListItem>
                    {system.database && (
                      <MetadataListItem label="数据库">
                        {system.database}
                      </MetadataListItem>
                    )}
                    {system.cache && (
                      <MetadataListItem label="缓存">
                        {system.cache}
                      </MetadataListItem>
                    )}
                    {system.uptime !== undefined && (
                      <MetadataListItem label="运行时长">
                        {formatUptime(system.uptime)}
                      </MetadataListItem>
                    )}
                  </MetadataList>
                </DashboardSection>
              )}
              {data.storage && (
                <DashboardSection
                  title="附件存储"
                  link={{ to: "/attachments", label: "管理附件" }}
                >
                  <Text>
                    已用 <strong>{formatBytes(data.storage.used)}</strong>
                    {data.storage.total !== undefined &&
                      data.storage.total > 0 &&
                      ` / ${formatBytes(data.storage.total)}`}
                  </Text>
                </DashboardSection>
              )}
            </VStack>
          </section>
        </>
      ) : null}
    </>
  );
}
