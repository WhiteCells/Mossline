import { useQueries } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Code } from "@astryxdesign/core/Code";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { apiClient } from "../../shared/api/api";
import { apiPaths } from "../../shared/api/paths";
import { messageFromError } from "../../shared/utils/normalize";

const checks = [
  ["当前用户", apiPaths.currentUser],
  ["控制台统计", apiPaths.dashboard],
  ["用户管理", apiPaths.users],
  ["文章管理", apiPaths.posts],
  ["分类管理", apiPaths.categories],
  ["标签管理", apiPaths.tags],
  ["动态管理", apiPaths.moments],
  ["友链管理", apiPaths.friends],
  ["附件管理", apiPaths.attachments],
  ["关于页面", apiPaths.about],
] as const;

export function ApiStatusPage() {
  const results = useQueries({
    queries: checks.map(([, path]) => ({
      queryKey: ["capability", path],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        apiClient.get<unknown>(path, {
          query:
            path === apiPaths.currentUser ||
            path === apiPaths.about ||
            path === apiPaths.dashboard
              ? undefined
              : { page: 1, size: 1 },
          signal,
        }),
      retry: false,
      staleTime: 30_000,
    })),
  });
  const refresh = () => results.forEach((result) => void result.refetch());

  return (
    <>
      <PageHeader
        title="API 状态"
        actions={
          <Button
            variant="outline"
            leftIcon={<RefreshCw aria-hidden="true" />}
            onClick={refresh}
          >
            重新探测
          </Button>
        }
      />
      <section
        className="api-status-list"
        aria-label="接口探测结果"
        aria-live="polite"
      >
        <List hasDividers density="balanced" edge="flush">
          {checks.map(([label, path], index) => {
            const result = results[index];
            const loading = !result || result.isLoading || result.isFetching;
            const ok = result?.isSuccess;
            const state = loading ? "正在探测…" : ok ? "可用" : "不可用";
            return (
              <ListItem
                key={path}
                label={label}
                description={
                  <>
                    <Code>GET {path}</Code>
                    {result?.isError && !loading && (
                      <Text type="supporting" color="secondary">
                        {messageFromError(result.error)}
                      </Text>
                    )}
                  </>
                }
                endContent={
                  <HStack gap={1.5} align="center">
                    <StatusDot
                      variant={loading ? "neutral" : ok ? "success" : "error"}
                      label={state}
                      aria-hidden="true"
                    />
                    <Text type="supporting" color="secondary">
                      {state}
                    </Text>
                  </HStack>
                }
              />
            );
          })}
        </List>
      </section>
    </>
  );
}
