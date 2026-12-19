import { useEffect, useMemo, useState, type Key } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  FolderTree,
  Edit3,
  Eye,
  Plus,
  Send,
  Star,
  Tags,
  Trash2,
  Undo2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { Button, LinkButton } from "../../shared/ui/Button";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../shared/ui/DataTable";
import { FilterSelect } from "../../shared/ui/FilterBar";
import { Pagination } from "../../shared/ui/Pagination";
import { useToast } from "../../shared/ui/Toast";
import { Calendar } from "@astryxdesign/core/Calendar";
import type { DateRange } from "@astryxdesign/core/DateRangeInput";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useListParams } from "../../shared/hooks/useListParams";
import { apiClient } from "../../shared/api/api";
import { formatDate } from "../../shared/utils/format";
import { messageFromError, normalizePage } from "../../shared/utils/normalize";
import { publicArticleUrl } from "../../shared/utils/publicSite";
import type { Category, EntityId, Post, Tag } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";
import { StatusBadge, displayName } from "../../shared/content/status";
import { postDateFilter, postDateRangePresets } from "./postDateRange";

export function PostsPage() {
  const { query, update } = useListParams();
  const [search, setSearch] = useState(query.search ?? "");
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [draftDateRange, setDraftDateRange] = useState<DateRange | null>(null);
  const { date_from, date_to } = query;
  const dateFilter = useMemo(
    () =>
      postDateFilter(
        typeof date_from === "string" ? date_from : undefined,
        typeof date_to === "string" ? date_to : undefined,
      ),
    [date_from, date_to],
  );
  const [selected, setSelected] = useState<Set<Key>>(new Set());
  const [topPost, setTopPost] = useState<Post | null>(null);
  const [confirm, setConfirm] = useState<{
    action: "delete" | "publish" | "offline";
    post?: Post;
    batch?: boolean;
  } | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  useEffect(() => setSearch(query.search ?? ""), [query.search]);
  const list = useQuery({
    queryKey: ["posts", query],
    queryFn: async ({ signal }) =>
      normalizePage<Post>(
        await apiClient.get<unknown>(apiPaths.posts, { query, signal }),
        ["items", "posts", "post"],
        { page: query.page, size: query.size },
      ),
    placeholderData: (value) => value,
  });
  const categories = useQuery({
    queryKey: ["categories", "post-filter"],
    queryFn: async ({ signal }) =>
      normalizePage<Category>(
        await apiClient.get<unknown>(apiPaths.categories, {
          query: { page: 1, size: 200 },
          signal,
        }),
        ["items", "categories"],
        { page: 1, size: 200 },
      ).items,
  });
  const tags = useQuery({
    queryKey: ["tags", "post-filter"],
    queryFn: async ({ signal }) =>
      normalizePage<Tag>(
        await apiClient.get<unknown>(apiPaths.tags, {
          query: { page: 1, size: 500 },
          signal,
        }),
        ["items", "tags"],
        { page: 1, size: 500 },
      ).items,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["posts"] });
  const operation = useMutation({
    mutationFn: async () => {
      if (!confirm) return;
      const ids = confirm.batch
        ? ([...selected] as EntityId[])
        : [confirm.post?.id as EntityId];
      if (confirm.action === "delete")
        return confirm.batch
          ? apiClient.delete<unknown, { ids: EntityId[] }>(apiPaths.posts, {
              body: { ids },
            })
          : apiClient.delete<unknown>(`${apiPaths.posts}/${ids[0]}`);
      return apiClient.patch<unknown, { ids: EntityId[]; status: string }>(
        `${apiPaths.posts}/status`,
        { ids, status: confirm.action === "publish" ? "published" : "offline" },
      );
    },
    onSuccess: async () => {
      await refresh();
      toast({ tone: "success", title: "操作成功" });
      setConfirm(null);
      setSelected(new Set());
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "操作失败",
        description: messageFromError(error),
      }),
  });
  const top = useMutation({
    mutationFn: (post: Post) =>
      apiClient.patch<Post, { is_top: boolean }>(
        `${apiPaths.posts}/${post.id}`,
        { is_top: !post.is_top },
      ),
    onSuccess: async () => {
      await refresh();
      toast({ tone: "success", title: "置顶状态已更新" });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "操作失败",
        description: messageFromError(error),
      }),
  });

  const columns = useMemo<DataTableColumn<Post>[]>(
    () => [
      {
        key: "title",
        header: "文章",
        cell: (post) => (
          <HStack
            gap={2}
            align="center"
            className="table-primary post-title-cell"
          >
            <VStack gap={0} className="post-title-cell__copy">
              <Text weight="medium" maxLines={1}>
                {post.title}
              </Text>
              <Text type="supporting" maxLines={1}>
                /{post.slug}
              </Text>
            </VStack>
            {post.is_top && (
              <Icon icon={Star} size="sm" color="warning" label="置顶文章" />
            )}
          </HStack>
        ),
      },
      {
        key: "status",
        width: 102,
        header: "状态",
        cell: (post) => <StatusBadge status={post.status} />,
      },
      {
        key: "category",
        width: 108,
        header: "分类",
        hideBelow: "tablet",
        cell: (post) => displayName(post.category),
      },
      {
        key: "tags",
        width: 150,
        header: "标签",
        hideBelow: "tablet",
        cell: (post) =>
          post.tags?.length
            ? post.tags
                .map((tag) =>
                  typeof tag === "string" ? tag : (tag?.name ?? ""),
                )
                .filter(Boolean)
                .join("、")
            : "—",
      },
      {
        key: "author",
        width: 104,
        header: "作者",
        hideBelow: "desktop",
        cell: (post) => displayName(post.author),
      },
      {
        key: "updated_at",
        width: 155,
        header: "更新时间",
        sortable: true,
        hideBelow: "tablet",
        cell: (post) => formatDate(post.updated_at),
      },
      {
        key: "published_at",
        width: 155,
        header: "发布时间",
        hideBelow: "tablet",
        cell: (post) => formatDate(post.published_at),
      },
      {
        key: "actions",
        header: "操作",
        width: 208,
        align: "right",
        cell: (post) => (
          <HStack gap={0.5} justify="end" className="table-actions">
            {post.status === "published" ? (
              <a
                className="icon-link"
                href={publicArticleUrl(post.slug)}
                target="_blank"
                rel="noreferrer"
                title="前台查看"
              >
                <Eye />
              </a>
            ) : (
              <span
                className="icon-link icon-link--disabled"
                aria-disabled="true"
                title="仅已发布文章可在前台查看"
              >
                <Eye />
              </span>
            )}
            <Button
              size="icon"
              variant="ghost"
              title={post.is_top ? "取消置顶" : "置顶"}
              onClick={() => setTopPost(post)}
            >
              <Star />
            </Button>
            <AstryxButton
              href={`/posts/${post.id}/edit`}
              as={Link}
              variant="ghost"
              size="md"
              isIconOnly
              label="编辑"
              tooltip="编辑"
              icon={<Edit3 aria-hidden="true" />}
            />
          </HStack>
        ),
      },
    ],
    [],
  );
  return (
    <>
      <DataTable
        toolbarStart={
          <LinkButton to="/posts/new" leftIcon={<Plus aria-hidden="true" />}>
            新建文章
          </LinkButton>
        }
        toolbarEnd={
          selected.size ? (
            <HStack gap={2} className="batch-actions" wrap="wrap">
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Send />}
                onClick={() => setConfirm({ action: "publish", batch: true })}
              >
                发布
              </Button>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Undo2 />}
                onClick={() => setConfirm({ action: "offline", batch: true })}
              >
                下架
              </Button>
              <Button
                size="sm"
                variant="danger"
                leftIcon={<Trash2 />}
                onClick={() => {
                  const post = list.data?.items.find((item) =>
                    selected.has(item.id),
                  );
                  setConfirm(
                    selected.size === 1 && post
                      ? { action: "delete", post }
                      : { action: "delete", batch: true },
                  );
                }}
              >
                删除 ({selected.size})
              </Button>
            </HStack>
          ) : undefined
        }
        columns={columns}
        search={{
          value: search,
          onChange: setSearch,
          onSubmit: () => update({ search: search.trim() }, true),
          placeholder: "搜索标题、Slug、摘要…",
          columnKey: "title",
        }}
        headerActions={{
          category: (
            <Popover
              label="分类筛选"
              padding={3}
              content={
                <FilterSelect
                  label="分类筛选"
                  value={String(query.category ?? "")}
                  onChange={(value) => update({ category: value }, true)}
                  width={240}
                  options={[
                    { value: "", label: "全部分类" },
                    ...(categories.data ?? []).map((item) => ({
                      value: String(item.id),
                      label: item.name,
                    })),
                  ]}
                />
              }
            >
              <IconButton
                label="分类筛选"
                variant="ghost"
                size="sm"
                icon={<FolderTree aria-hidden="true" size={16} />}
              />
            </Popover>
          ),
          tags: (
            <Popover
              label="标签筛选"
              padding={3}
              content={
                <FilterSelect
                  label="标签筛选"
                  value={String(query.tag ?? "")}
                  onChange={(value) => update({ tag: value }, true)}
                  width={240}
                  options={[
                    { value: "", label: "全部标签" },
                    ...(tags.data ?? []).map((item) => ({
                      value: String(item.id),
                      label: item.name,
                    })),
                  ]}
                />
              }
            >
              <IconButton
                label="标签筛选"
                variant="ghost"
                size="sm"
                icon={<Tags aria-hidden="true" size={16} />}
              />
            </Popover>
          ),
          published_at: (
            <Popover
              label="发布时间范围"
              padding={3}
              isOpen={dateFilterOpen}
              onOpenChange={(isOpen) => {
                if (isOpen) setDraftDateRange(dateFilter.value ?? null);
                setDateFilterOpen(isOpen);
              }}
              width={640}
              content={
                <VStack gap={3} className="post-date-filter">
                  <HStack gap={1} wrap="wrap">
                    {postDateRangePresets.map((preset) => (
                      <Button
                        key={preset.label}
                        size="sm"
                        variant="outline"
                        onClick={() => setDraftDateRange(preset.getRange())}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </HStack>
                  <Calendar
                    mode="range"
                    value={draftDateRange}
                    onChange={setDraftDateRange}
                    numberOfMonths={2}
                    weekStartsOn="mon"
                  />
                  <HStack gap={2} justify="end">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!draftDateRange && !date_from && !date_to}
                      onClick={() => setDraftDateRange(null)}
                    >
                      清除
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDateFilterOpen(false)}
                    >
                      取消
                    </Button>
                    <Button
                      size="sm"
                      disabled={!draftDateRange && !date_from && !date_to}
                      onClick={() => {
                        update(
                          {
                            date_from: draftDateRange?.start,
                            date_to: draftDateRange?.end,
                          },
                          true,
                        );
                        setDateFilterOpen(false);
                      }}
                    >
                      确认筛选
                    </Button>
                  </HStack>
                </VStack>
              }
            >
              <IconButton
                label="发布时间范围"
                variant="ghost"
                size="sm"
                icon={<CalendarDays aria-hidden="true" size={16} />}
              />
            </Popover>
          ),
        }}
        data={list.data?.items ?? []}
        rowKey={(post) => post.id}
        loading={list.isLoading}
        error={list.isError ? messageFromError(list.error) : null}
        onRetry={() => void list.refetch()}
        statusFilter={{
          value: query.status ?? "",
          onChange: (value) => update({ status: value }, true),
          options: [
            { value: "", label: "全部状态" },
            { value: "draft", label: "草稿" },
            { value: "published", label: "已发布" },
            { value: "scheduled", label: "定时发布" },
            { value: "offline", label: "已下架" },
          ],
        }}
        selectedKeys={selected}
        onSelectionChange={setSelected}
        sort={
          query.sort
            ? { key: query.sort, direction: query.order ?? "desc" }
            : undefined
        }
        onSortChange={(sort) =>
          update(
            sort
              ? { sort: sort.key, order: sort.direction }
              : { sort: undefined, order: undefined },
            true,
          )
        }
        emptyTitle="还没有文章"
        emptyDescription="使用上方按钮创建第一篇文章。"
      />
      {list.data && (
        <Pagination
          page={list.data.pagination.page}
          pageSize={list.data.pagination.size}
          total={list.data.pagination.total}
          onPageChange={(page) => update({ page })}
          onPageSizeChange={(size) => update({ page: 1, size })}
        />
      )}
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => !operation.isPending && setConfirm(null)}
        onConfirm={() => operation.mutateAsync()}
        loading={operation.isPending}
        danger={confirm?.action === "delete"}
        title={
          confirm?.action === "delete"
            ? `删除${confirm.batch ? `所选 ${selected.size} 篇文章` : "文章"}？`
            : `${confirm?.action === "publish" ? "发布" : "下架"}所选文章？`
        }
        description={
          confirm?.action === "delete"
            ? "删除会影响文章内容及附件关联，操作完成后可能无法恢复。"
            : "状态变更会立即影响前台内容可见性。"
        }
        confirmLabel="确认操作"
      />
      <ConfirmDialog
        open={topPost !== null}
        onClose={() => !top.isPending && setTopPost(null)}
        onConfirm={async () => {
          if (topPost) await top.mutateAsync(topPost);
          setTopPost(null);
        }}
        loading={top.isPending}
        danger={false}
        title={topPost?.is_top ? "取消置顶这篇文章？" : "置顶这篇文章？"}
        description="置顶状态会立即改变前台文章的展示顺序。"
        confirmLabel="确认变更"
      />
    </>
  );
}
