import type { Key, ReactNode, SetStateAction } from "react";
import { Search } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState as AstryxEmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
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
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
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
  toolbarStart?: ReactNode;
  toolbarEnd?: ReactNode;
  search?: {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    placeholder: string;
    columnKey?: string;
  };
  headerActions?: Record<string, ReactNode>;
  sort?: TableSort;
  onSortChange?: (sort: TableSort | undefined) => void;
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
  toolbarStart,
  toolbarEnd,
  search,
  headerActions,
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
    allowUnsortedState: true,
    onSortChange: (next) => {
      const first = next[0];
      if (!onSortChange) return;
      if (!first) {
        onSortChange(undefined);
        return;
      }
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
  const toolbar =
    toolbarStart || toolbarEnd ? (
      <HStack
        gap={2}
        align="center"
        justify="between"
        wrap="wrap"
        className="ui-table-toolbar"
      >
        <HStack gap={2} align="center" wrap="wrap">
          {toolbarStart}
        </HStack>
        <HStack gap={2} align="center" wrap="wrap">
          {toolbarEnd}
        </HStack>
      </HStack>
    ) : null;

  const searchColumnKey = search?.columnKey ?? columns[0]?.key;
  const headerActionPlugin: TablePlugin<Row<T>> = {
    transformHeaderCell: (props, column) => {
      const actions = [
        search && column.key === searchColumnKey ? (
          <Popover
            key="search"
            label={search.placeholder}
            padding={3}
            content={
              <form
                className="ui-table-search-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  search.onSubmit();
                }}
              >
                <TextInput
                  type="search"
                  label={search.placeholder}
                  size="sm"
                  width={280}
                  value={search.value}
                  onChange={search.onChange}
                  placeholder={search.placeholder}
                  startIcon="search"
                  hasClear
                />
                <Button label="确认搜索" size="sm" type="submit" />
              </form>
            }
          >
            <IconButton
              label={search.placeholder}
              variant="ghost"
              size="sm"
              icon={<Search aria-hidden="true" size={16} />}
            />
          </Popover>
        ) : null,
        headerActions?.[column.key],
      ].filter((action) => action != null);

      if (!actions.length) return props;
      return {
        ...props,
        after: (
          <>
            {props.after}
            <HStack
              gap={0.5}
              align="center"
              className="ui-table-header-actions"
            >
              {actions}
            </HStack>
          </>
        ),
      };
    },
  };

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
  if (search || headerActions) plugins.headerActions = headerActionPlugin;

  if (loading) {
    return (
      <VStack gap={2} className="ui-table-layout">
        {toolbar}
        <Card padding={4} className="ui-table-card">
          <LoadingState label="正在加载列表…" />
        </Card>
      </VStack>
    );
  }
  if (error && !hasStatusFilter) {
    return (
      <VStack gap={2} className="ui-table-layout">
        {toolbar}
        <Card padding={4} className="ui-table-card">
          <ErrorState description={error} onRetry={onRetry} />
        </Card>
      </VStack>
    );
  }

  return (
    <VStack gap={2} className="ui-table-layout">
      {toolbar}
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
    </VStack>
  );
}
