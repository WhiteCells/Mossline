import {
  Fragment,
  useState,
  type Key,
  type ReactNode,
  type SetStateAction,
} from "react";
import { ArrowUpDown } from "lucide-react";
import { Button } from "./Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import {
  MetadataList,
  MetadataListItem,
} from "@astryxdesign/core/MetadataList";
import { usePowerSearchConfig } from "@astryxdesign/core/PowerSearch";
import { Heading } from "@astryxdesign/core/Heading";
import {
  Table,
  pixel,
  proportional,
  useTableFiltering,
  useTableRowExpansion,
  useTableSelection,
  useTableSelectionState,
  useTableSortable,
} from "@astryxdesign/core/Table";
import type { TableColumn, TablePlugin } from "@astryxdesign/core/Table";
import { VStack } from "@astryxdesign/core/VStack";
import {
  TableFilter,
  TableSearch,
  type FilterOption,
  type TableSearchProps,
} from "./TableFilter";
import { Pagination, type PaginationProps } from "./Pagination";
import { EmptyState, ErrorState, LoadingState } from "./States";

export type SortDirection = "asc" | "desc";

export interface TableSort {
  key: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  width?: number;
  align?: "left" | "center" | "right";
}

export interface DataTableProps<T> {
  title?: string;
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => Key;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  toolbarStart?: ReactNode;
  toolbarEnd?: ReactNode;
  search?: TableSearchProps;
  pagination?: PaginationProps;
  onClearFilters?: () => void;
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
  emptyTitle?: string;
  emptyDescription?: string;
}

type Row<T> = T & Record<string, unknown>;

/** 在保留业务列配置的前提下，用 Astryx Table 负责语义表格、选择与排序交互。 */
export function DataTable<T extends object>({
  title,
  columns,
  data,
  rowKey,
  loading = false,
  error,
  onRetry,
  toolbarStart,
  toolbarEnd,
  search,
  pagination,
  onClearFilters,
  headerActions,
  sort,
  onSortChange,
  statusFilter,
  selectedKeys,
  onSelectionChange,
  emptyTitle,
  emptyDescription,
}: DataTableProps<T>) {
  const rows = data as Row<T>[];
  const getStringKey = (row: Row<T>) => String(rowKey(row as T));
  const compact = useMediaQuery("(max-width: 47.5rem)");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  // 小屏将其余列收进可展开的同一行，复用桌面表格的字段与操作。
  const visibleColumns = compact
    ? columns.filter((column, index) => index === 0 || column.key === "status")
    : columns;
  const details = columns.filter((column) => !visibleColumns.includes(column));
  const expansionPlugin = useTableRowExpansion<Row<T>>({
    expandedKeys: expanded,
    onToggle: (key) =>
      setExpanded((current) => (current.has(key) ? new Set() : new Set([key]))),
    getRowKey: getStringKey,
    hasRowClickExpansion: true,
    renderExpanded: (row) => (
      <MetadataList>
        {details.map((column) => (
          <MetadataListItem key={column.key} label={column.header}>
            {column.cell(row)}
          </MetadataListItem>
        ))}
      </MetadataList>
    ),
  });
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
  const sortable = columns.filter((column) => column.sortable);
  const toolbar =
    title || toolbarStart || toolbarEnd ? (
      <HStack
        gap={2}
        align="center"
        justify="between"
        wrap="wrap"
        className="ui-table-toolbar"
      >
        {title && (
          <Heading level={1} className="page-header__title">
            {title}
          </Heading>
        )}
        <HStack
          gap={2}
          align="center"
          justify="end"
          wrap="wrap"
          className="ui-table-toolbar__actions"
        >
          {toolbarStart}
          {compact && (
            <HStack gap={0.5} align="center" wrap="wrap">
              {search && <TableSearch {...search} />}
              {Object.entries(headerActions ?? {}).map(([key, action]) => (
                <Fragment key={key}>{action}</Fragment>
              ))}
              {onSortChange && sortable.length > 0 && (
                <TableFilter
                  label="排序方式"
                  icon={ArrowUpDown}
                  value={sort ? `${sort.key}:${sort.direction}` : ""}
                  options={[
                    { value: "", label: "默认排序" },
                    ...sortable.flatMap(({ key, header }) => [
                      { value: `${key}:desc`, label: `${header}降序` },
                      { value: `${key}:asc`, label: `${header}升序` },
                    ]),
                  ]}
                  onChange={(value) => {
                    const [key, order] = value.split(":");
                    onSortChange(
                      key
                        ? { key, direction: order === "asc" ? "asc" : "desc" }
                        : undefined,
                    );
                  }}
                />
              )}
            </HStack>
          )}
          {toolbarEnd}
        </HStack>
      </HStack>
    ) : null;

  const searchColumnKey = columns[0]?.key;
  const headerActionPlugin: TablePlugin<Row<T>> = {
    transformHeaderCell: (props, column) => {
      const hasSearch = search && column.key === searchColumnKey;
      const action = headerActions?.[column.key];
      if (!hasSearch && !action) return props;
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
              {hasSearch && <TableSearch {...search} />}
              {action}
            </HStack>
          </>
        ),
      };
    },
  };

  const tableColumns: TableColumn<Row<T>>[] = visibleColumns.map(
    (column, index) => ({
      key: column.key,
      header: column.header,
      align:
        column.align === "right"
          ? "end"
          : column.align === "center"
            ? "center"
            : "start",
      width: compact
        ? index === 0
          ? proportional(1)
          : pixel(100)
        : typeof column.width === "number"
          ? pixel(column.width)
          : proportional(index === 0 ? 2 : 1, {
              minWidth: index === 0 ? 190 : 116,
            }),
      sortable: Boolean(column.sortable && onSortChange),
      filter: column.key === "status" && statusFilter ? "status" : undefined,
      renderCell: (row) => column.cell(row as T),
    }),
  );

  const plugins: Record<string, TablePlugin<Row<T>>> = {};
  if (selectedKeys && onSelectionChange) plugins.selection = selectionPlugin;
  if (compact && details.length) plugins.expansion = expansionPlugin;
  if (!compact && onSortChange) plugins.sort = sortPlugin;
  if (statusFilter) plugins.filter = filterPlugin;
  if (!compact && (search || headerActions))
    plugins.headerActions = headerActionPlugin;

  // 保持列头及筛选入口挂载。状态区放在表格滚动区域外，窄屏也能看到重试按钮。
  return (
    <>
      <VStack gap={2} className="ui-table-layout">
        {toolbar}
        <Card padding={0} className="ui-table-card">
          <Table<Row<T>>
            data={rows}
            columns={tableColumns}
            idKey={getStringKey}
            density="compact"
            dividers="rows"
            hasHover
            plugins={plugins}
            emptyState={false}
          />
          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState description={error} onRetry={onRetry} compact />
          ) : !rows.length ? (
            onClearFilters ? (
              <EmptyState
                title="没有符合筛选条件的结果"
                description="请更换关键词或清除筛选条件。"
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={onClearFilters}
                  >
                    清除筛选
                  </Button>
                }
                compact
              />
            ) : (
              <EmptyState
                title={emptyTitle}
                description={emptyDescription}
                compact
              />
            )
          ) : null}
        </Card>
      </VStack>
      {pagination && pagination.total > 0 && <Pagination {...pagination} />}
    </>
  );
}
