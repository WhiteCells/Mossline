import { useEffect, useState, type Key } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api/admin/client";
import { queryKeys } from "../api/admin/query";
import { useListParams } from "../hooks/useListParams";
import type { EntityId, ListQuery } from "../types/content";
import type { DataTableProps } from "../ui/DataTable";
import type { FilterOption } from "../ui/TableFilter";
import { messageFromError, normalizePage } from "../utils/normalize";

interface ListOptions {
  queryKey: string;
  endpoint: string;
  listKeys: readonly string[];
  searchPlaceholder: string;
  statusOptions?: readonly FilterOption[];
  defaults?: Partial<ListQuery>;
  defaultOrder?: "asc" | "desc";
}

export const activationOptions = [
  { value: "active", label: "已启用" },
  { value: "disabled", label: "已禁用" },
];

export const publicationOptions = [
  { value: "draft", label: "草稿" },
  { value: "published", label: "已发布" },
  { value: "scheduled", label: "定时发布" },
  { value: "offline", label: "已下架" },
];

/** 列表内容、勾选项和分页都以同一次查询为准。 */
export function useResourceList<T extends { id: EntityId }>({
  queryKey,
  endpoint,
  listKeys,
  searchPlaceholder,
  statusOptions,
  defaults,
  defaultOrder = "desc",
}: ListOptions) {
  const { query, update } = useListParams(defaults);
  const client = useQueryClient();
  const list = useQuery({
    queryKey: [queryKey, "list", query],
    queryFn: async ({ signal }) =>
      normalizePage<T>(
        await apiClient.get<unknown>(endpoint, { query, signal }),
        listKeys,
        query,
      ),
  });

  const [selection, setSelection] = useState<{
    query: ListQuery;
    keys: Set<Key>;
  }>();
  // 失效的缓存等待首个响应，当前页主动刷新时仍保留已确认的行。
  const pending =
    list.isPending || (list.isFetching && !list.isFetchedAfterMount);
  const page = list.isSuccess && !pending ? list.data : undefined;
  const lastPage = page && Math.max(1, page.pagination.total_pages);
  const outOfRange = lastPage !== undefined && query.page > lastPage;
  useEffect(() => {
    if (outOfRange) update({ page: lastPage });
  }, [outOfRange, lastPage, update]);
  const rows = !outOfRange && page ? page.items : [];
  const selected = new Set<Key>(
    selection?.query === query
      ? rows.map((row) => row.id).filter((id) => selection.keys.has(id))
      : [],
  );
  const setSelected = (keys: Set<Key>) => setSelection({ query, keys });
  const filters = Object.keys(query).filter(
    (key) =>
      !["page", "size", "sort", "order"].includes(key) &&
      query[key] !== undefined,
  );
  const pagination = !outOfRange ? page?.pagination : undefined;
  const tableProps: Omit<DataTableProps<T>, "columns"> = {
    data: rows,
    rowKey: (row) => row.id,
    loading: pending || outOfRange,
    error: list.isError ? messageFromError(list.error) : null,
    onRetry: () => void list.refetch(),
    selectedKeys: selected,
    onSelectionChange: setSelected,
    search: {
      value: query.search ?? "",
      onSubmit: (search) => update({ search }, true),
      placeholder: searchPlaceholder,
    },
    statusFilter: statusOptions && {
      value: query.status ?? "",
      onChange: (status) => update({ status }, true),
      options: statusOptions,
    },
    onClearFilters: filters.length
      ? () =>
          update(
            Object.fromEntries(filters.map((key) => [key, undefined])),
            true,
          )
      : undefined,
    sort: query.sort
      ? { key: query.sort, direction: query.order ?? defaultOrder }
      : undefined,
    onSortChange: (sort) =>
      update({ sort: sort?.key, order: sort?.direction }, true),
    pagination: pagination && {
      page: pagination.page,
      pageSize: pagination.size,
      total: pagination.total,
      onPageChange: (page) => update({ page }),
      onPageSizeChange: (size) => update({ page: 1, size }),
    },
  };

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: [queryKey] }),
      client.invalidateQueries({ queryKey: queryKeys.dashboard }),
    ]);

  return { query, update, tableProps, selected, setSelected, refresh };
}
