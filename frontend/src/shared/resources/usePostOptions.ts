import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/admin/client";
import { apiPaths } from "../api/admin/paths";
import type { Category, Tag } from "../types/content";
import { normalizePage } from "../utils/normalize";

function useOptions<T>(
  resource: "categories" | "tags",
  singular: string,
  status?: "active",
) {
  return useQuery({
    queryKey: [resource, "options", status ?? "all"],
    queryFn: async ({ signal }) => {
      const options: T[] = [];
      // 接口每页最多 200 条，全部取齐后再让选择器解析当前选项。
      for (let page = 1; ; page++) {
        const query = { page, size: 200, status };
        const { items, pagination } = normalizePage<T>(
          await apiClient.get<unknown>(apiPaths[resource], { query, signal }),
          ["items", resource, singular],
          query,
        );
        options.push(...items);
        if (!items.length || page >= pagination.total_pages) return options;
      }
    },
  });
}

export function usePostOptions(status?: "active") {
  const categories = useOptions<Category>("categories", "category", status);
  const tags = useOptions<Tag>("tags", "tag", status);
  return { categories, tags };
}
