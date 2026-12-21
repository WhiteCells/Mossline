import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../api/admin/query";
import type { Moment, Post } from "../types/content";

/** 服务器返回的是完整详情，只刷新依赖它的列表、统计和附件引用。 */
export function syncSavedDocument(
  client: QueryClient,
  resource: "posts" | "moments",
  document: Post | Moment,
) {
  const keys = queryKeys[resource];
  client.setQueryData(keys.detail(String(document.id)), document);
  return Promise.all(
    [keys.list(), queryKeys.dashboard, queryKeys.attachments.all].map(
      (queryKey) => client.invalidateQueries({ queryKey }),
    ),
  );
}
