import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "../../shared/ui/PageHeader";
import { LinkButton } from "../../shared/ui/Button";
import { ErrorState, LoadingState } from "../../shared/ui/States";
import { apiClient } from "../../shared/api/api";
import { formatBytes, formatDate } from "../../shared/utils/format";
import { messageFromError } from "../../shared/utils/normalize";
import type { DashboardData } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";
import { StatusBadge } from "../../shared/content/status";

const stats = [
  { key: "posts", label: "文章", href: "/posts" },
  { key: "moments", label: "动态", href: "/moments" },
  { key: "attachments", label: "附件", href: "/attachments" },
  { key: "categories", label: "分类", href: "/categories" },
  { key: "tags", label: "标签", href: "/tags" },
  { key: "users", label: "用户", href: "/users" },
] as const;

export function DashboardPage() {
  const query = useQuery({
    queryKey: ["dashboard"],
    queryFn: ({ signal }) =>
      apiClient.get<DashboardData>(apiPaths.dashboard, { signal }),
    refetchInterval: 60_000,
  });

  const data = query.data;
  const apiStatus = data?.system?.api;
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
      {query.isLoading ? (
        <LoadingState label="正在加载控制台…" />
      ) : query.isError ? (
        <ErrorState
          title="无法加载控制台"
          description={messageFromError(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : data ? (
        <>
          <section className="dashboard-stats" aria-label="站点统计">
            {stats.map(({ key, label, href }) => (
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
            <VStack as="section" gap={3} className="dashboard-section">
              <HStack justify="between" align="center" gap={2}>
                <Heading level={2}>近期文章</Heading>
                <Link className="dashboard-link" to="/posts">
                  全部文章 ↗
                </Link>
              </HStack>
              {data.recent_posts.length ? (
                <List hasDividers density="compact" edge="flush">
                  {data.recent_posts.slice(0, 6).map((post) => (
                    <ListItem
                      key={post.id}
                      href={`/posts/${post.id}/edit`}
                      label={post.title}
                      description={`${typeof post.category === "string" ? post.category : post.category?.name || "未分类"} · ${formatDate(post.updated_at)}`}
                      endContent={<StatusBadge status={post.status} />}
                    />
                  ))}
                </List>
              ) : (
                <Text color="secondary">暂无文章。</Text>
              )}
            </VStack>
            <VStack gap={5} className="dashboard-aside">
              <VStack as="section" gap={3} className="dashboard-section">
                <HStack justify="between" align="center" gap={2}>
                  <Heading level={2}>服务状态</Heading>
                  <Link className="dashboard-link" to="/api-status">
                    查看详情 ↗
                  </Link>
                </HStack>
                <MetadataList>
                  <MetadataListItem label="API">
                    {apiStatus === "healthy"
                      ? "正常"
                      : apiStatus === "degraded"
                        ? "部分异常"
                        : apiStatus === "down"
                          ? "不可用"
                          : "未报告"}
                  </MetadataListItem>
                  <MetadataListItem label="数据库">
                    {data.system?.database || "未报告"}
                  </MetadataListItem>
                  <MetadataListItem label="缓存">
                    {data.system?.cache || "未报告"}
                  </MetadataListItem>
                  <MetadataListItem label="运行时长">
                    {data.system?.uptime === undefined
                      ? "未报告"
                      : `${Math.floor(data.system.uptime / 3600)} 小时`}
                  </MetadataListItem>
                </MetadataList>
              </VStack>
              <VStack as="section" gap={3} className="dashboard-section">
                <Heading level={2}>附件存储</Heading>
                {data.storage ? (
                  <VStack gap={2}>
                    <Text>
                      <strong>{formatBytes(data.storage.used)}</strong> /{" "}
                      {formatBytes(data.storage.total)}
                    </Text>
                    <ProgressBar
                      label="附件存储使用率"
                      isLabelHidden
                      value={Math.min(
                        100,
                        Math.round(
                          (data.storage.used /
                            Math.max(data.storage.total, 1)) *
                            100,
                        ),
                      )}
                      max={100}
                      hasValueLabel
                      variant="accent"
                    />
                  </VStack>
                ) : (
                  <Text color="secondary">暂无存储统计。</Text>
                )}
              </VStack>
            </VStack>
            <VStack as="section" gap={3} className="dashboard-section">
              <Heading level={2}>最近操作</Heading>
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
            </VStack>
          </section>
        </>
      ) : null}
    </>
  );
}
