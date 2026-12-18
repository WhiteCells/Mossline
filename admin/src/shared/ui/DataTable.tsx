import type { Key, ReactNode, SetStateAction } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState as AstryxEmptyState } from "@astryxdesign/core/EmptyState";
import { usePowerSearchConfig } from "@astryxdesign/core/PowerSearch";
import {
  Table,
  pixel,
  proportional,
  useTableFiltering,
  useTableSelection,
  useTableSelectionState,
  useTableSortable,
} from "@astryxdesign/core/Table";
import type { TableColumn, TablePlugin } from "@astryxdesign/core/Table";
import type { FilterOption } from "./FilterBar";
import { ErrorState, LoadingState } from "./States";

export type SortDirection = "asc" | "desc";

export interface TableSort {
  key: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  width?: number | string;
  align?: "left" | "center" | "right";
  hideBelow?: "tablet" | "desktop";
  headerLabel?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => Key;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  statusFilter?: {
    value: string;
    onChange: (value: string) => void;
    options: readonly FilterOption[];
  };
  selectedKeys?: Set<Key>;
  onSelectionChange?: (keys: Set<Key>) => void;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  caption?: string;
}

type Row<T> = T & Record<string, unknown>;

/** 在保留业务列配置的前提下，用 Astryx Table 负责语义表格、选择与排序交互。 */
export function DataTable<T extends object>({
  columns,
  data,
  rowKey,
  loading = false,
  error,
  onRetry,
  sort,
  onSortChange,
  statusFilter,
  selectedKeys,
  onSelectionChange,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: DataTableProps<T>) {
  const rows = data as Row<T>[];
  const getStringKey = (row: Row<T>) => String(rowKey(row as T));
  const selectedStrings = new Set(
    Array.from(selectedKeys ?? [], (key) => String(key)),
  );

  const { selectionConfig } = useTableSelectionState<Row<T>>({
    data: rows,
    idKey: getStringKey,
    selectedKeys: selectedStrings,
    setSelectedKeys: (update: SetStateAction<Set<string>>) => {
      if (!onSelectionChange) return;
      const nextStrings =
        typeof update === "function" ? update(selectedStrings) : update;
      const next = new Set<Key>();
      nextStrings.forEach((key) => {
        const found = rows.find((row) => getStringKey(row) === key);
        next.add(found ? rowKey(found as T) : key);
      });
      onSelectionChange(next);
    },
  });
  const selectionPlugin = useTableSelection<Row<T>>(selectionConfig);

  const sortPlugin = useTableSortable<Row<T>>({
    sort: sort
      ? [
          {
            sortKey: sort.key,
            direction: sort.direction === "asc" ? "ascending" : "descending",
          },
        ]
      : [],
    allowUnsortedState: false,
    onSortChange: (next) => {
      const first = next[0];
      if (!first || !onSortChange) return;
      onSortChange({
        key: first.sortKey,
        direction: first.direction === "ascending" ? "asc" : "desc",
      });
    },
  });

  const { config: searchConfig } = usePowerSearchConfig(
    statusFilter
      ? [
          {
            key: "status",
            type: "enum",
            label: "状态",
            enumValues: statusFilter.options.filter(
              ({ value }) => value !== "",
            ),
          },
        ]
      : [],
  );
  // Astryx 负责列头交互，筛选值仍由页面同步到 URL 并发给服务端。
  const filterPlugin = useTableFiltering<Row<T>>({
    filters: { status: statusFilter?.value || undefined },
    onFilterChange: (key, value) => {
      if (key === "status")
        statusFilter?.onChange(typeof value === "string" ? value : "");
    },
    searchConfig,
  });
  const hasStatusFilter = Boolean(statusFilter?.value);

  if (loading) {
    return (
      <Card padding={4} className="ui-table-card">
        <LoadingState label="正在加载列表…" />
      </Card>
    );
  }
  if (error && !hasStatusFilter) {
    return (
      <Card padding={4} className="ui-table-card">
        <ErrorState description={error} onRetry={onRetry} />
      </Card>
    );
  }

  const tableColumns: TableColumn<Row<T>>[] = columns.map((column, index) => ({
    key: column.key,
    header: column.header,
    align:
      column.align === "right"
        ? "end"
        : column.align === "center"
          ? "center"
          : "start",
    width:
      typeof column.width === "number"
        ? pixel(column.width)
        : proportional(index === 0 ? 2 : 1, {
            minWidth: index === 0 ? 190 : 116,
          }),
    sortable: Boolean(column.sortable && onSortChange),
    filter: column.key === "status" && statusFilter ? "status" : undefined,
    renderCell: (row) => column.cell(row as T, 0),
  }));

  const plugins: Record<string, TablePlugin<Row<T>>> = {};
  if (selectedKeys && onSelectionChange) plugins.selection = selectionPlugin;
  if (onSortChange) plugins.sort = sortPlugin;
  if (statusFilter) plugins.filter = filterPlugin;

  return (
    <Card padding={0} className="ui-table-card">
      <Table<Row<T>>
        data={error ? [] : rows}
        columns={tableColumns}
        idKey={getStringKey}
        density="compact"
        dividers="rows"
        hasHover
        plugins={Object.keys(plugins).length ? plugins : undefined}
        emptyState={
          error ? (
            <ErrorState description={error} onRetry={onRetry} />
          ) : hasStatusFilter ? (
            <AstryxEmptyState
              title="没有符合筛选条件的结果"
              actions={
                <Button
                  label="清除状态筛选"
                  size="sm"
                  variant="secondary"
                  onClick={() => statusFilter?.onChange("")}
                />
              }
              isCompact
            />
          ) : (
            <AstryxEmptyState
              title={emptyTitle ?? "暂无数据"}
              description={emptyDescription}
              actions={emptyAction}
              isCompact
            />
          )
        }
      />
    </Card>
  );
}
