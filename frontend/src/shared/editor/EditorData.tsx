import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/admin/client";
import { apiPaths } from "../api/admin/paths";
import { queryKeys } from "../api/admin/query";
import type { Moment, Post } from "../types/content";
import { ErrorState, LoadingState } from "../ui/States";
import { messageFromError } from "../utils/normalize";

interface Documents {
  posts: Post;
  moments: Moment;
}

/** 详情就绪后再挂载编辑器。新建路由不请求空 ID，也不复用上次的草稿。 */
export function EditorData<T extends keyof Documents>({
  resource,
  id,
  children,
}: {
  resource: T;
  id?: string;
  children: (document?: Documents[T]) => ReactNode;
}) {
  const label = resource === "posts" ? "文章" : "动态";
  const detail = useQuery({
    queryKey: queryKeys[resource].detail(id ?? ""),
    queryFn: async ({ signal }) => {
      const data = await apiClient.get<Documents[T]>(
        `${apiPaths[resource]}/${id}`,
        { signal },
      );
      if (!data || typeof data.content !== "string" || String(data.id) !== id)
        throw new Error(`${label}详情不完整，请重新加载。`);
      return data;
    },
    enabled: Boolean(id),
    gcTime: 0,
    refetchOnReconnect: false,
  });

  // 首次打开等待过期缓存刷新。之后的后台请求及其错误不能卸载已打开的表单。
  const documentKey = `${resource}/${id}`;
  const [opened, setOpened] = useState<string>();
  const ready = detail.isSuccess && detail.fetchStatus === "idle";
  useEffect(() => {
    if (ready) setOpened(documentKey);
  }, [documentKey, ready]);

  if (!id) return children();
  if (detail.data && (ready || opened === documentKey))
    return children(detail.data);
  if (detail.isError) {
    return (
      <ErrorState
        title={`无法打开${label}`}
        description={messageFromError(detail.error)}
        onRetry={() => void detail.refetch()}
      />
    );
  }
  return <LoadingState />;
}
