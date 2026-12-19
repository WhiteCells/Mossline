import { useEffect, useRef, useState, type Key } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Copy,
  Eye,
  File,
  Link2,
  Pencil,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../shared/ui/DataTable";
import { FilterSelect } from "../../shared/ui/FilterBar";
import { Modal } from "../../shared/ui/Modal";
import { Pagination } from "../../shared/ui/Pagination";
import { useToast } from "../../shared/ui/Toast";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Popover } from "@astryxdesign/core/Popover";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useListParams } from "../../shared/hooks/useListParams";
import { apiClient } from "../../shared/api/api";
import { formatBytes, formatDate } from "../../shared/utils/format";
import { messageFromError, normalizePage } from "../../shared/utils/normalize";
import type { Attachment, EntityId } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";

export function AttachmentsPage() {
  const { query, update } = useListParams({
    sort: "created_at",
    order: "desc",
    size: 20,
  });
  const [search, setSearch] = useState(query.search ?? "");
  const [selected, setSelected] = useState<Set<Key>>(new Set());
  const [preview, setPreview] = useState<Attachment | null>(null);
  const [renaming, setRenaming] = useState<Attachment | null>(null);
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState<Attachment | "batch" | null>(null);
  const [uploads, setUploads] = useState<
    Array<{ name: string; progress: number; error?: string }>
  >([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  useEffect(() => setSearch(query.search ?? ""), [query.search]);
  const list = useQuery({
    queryKey: ["attachments", query],
    queryFn: async ({ signal }) =>
      normalizePage<Attachment>(
        await apiClient.get<unknown>(apiPaths.attachments, { query, signal }),
        ["items", "attachments", "files"],
        { page: query.page, size: query.size },
      ),
    placeholderData: (value) => value,
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["attachments"] });
  const remove = useMutation({
    mutationFn: () =>
      deleting === "batch"
        ? apiClient.delete<unknown, { ids: EntityId[] }>(apiPaths.attachments, {
            body: { ids: [...selected] as EntityId[] },
          })
        : apiClient.delete<unknown>(
            `${apiPaths.attachments}/${deleting && deleting.id}`,
          ),
    onSuccess: async () => {
      await refresh();
      setDeleting(null);
      setSelected(new Set());
      toast({ tone: "success", title: "附件已删除" });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "删除失败",
        description: messageFromError(error),
      }),
  });
  const rename = useMutation({
    mutationFn: () =>
      apiClient.patch<Attachment, { name: string }>(
        `${apiPaths.attachments}/${renaming?.id}`,
        { name: name.trim() },
      ),
    onSuccess: async () => {
      await refresh();
      setRenaming(null);
      toast({ tone: "success", title: "附件已重命名" });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "重命名失败",
        description: messageFromError(error),
      }),
  });
  async function uploadFiles(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      setUploads((items) => [...items, { name: file.name, progress: 0 }]);
      try {
        await apiClient.upload<Attachment>(apiPaths.attachments, file, {
          onProgress: (progress) =>
            setUploads((items) =>
              items.map((item) =>
                item.name === file.name
                  ? { ...item, progress: progress.percent ?? 0 }
                  : item,
              ),
            ),
        });
        setUploads((items) => items.filter((item) => item.name !== file.name));
        toast({ tone: "success", title: `${file.name} 上传成功` });
      } catch (error) {
        setUploads((items) =>
          items.map((item) =>
            item.name === file.name
              ? { ...item, error: messageFromError(error) }
              : item,
          ),
        );
        toast({
          tone: "error",
          title: `${file.name} 上传失败`,
          description: messageFromError(error),
        });
      }
    }
    await refresh();
    if (inputRef.current) inputRef.current.value = "";
  }
  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast({ tone: "success", title: "地址已复制" });
    } catch {
      toast({
        tone: "error",
        title: "复制失败",
        description: "浏览器未授权剪贴板访问。",
      });
    }
  }
  const columns: DataTableColumn<Attachment>[] = [
    {
      key: "name",
      header: "附件",
      cell: (item) => (
        <HStack gap={3} align="center" className="attachment-cell">
          {item.mime_type.startsWith("image/") ? (
            <Avatar
              name={item.name}
              src={item.url}
              shape="rounded"
              size="md"
              tooltip={false}
            />
          ) : (
            <Card variant="muted" padding={2}>
              <Icon icon={File} size="sm" color="secondary" />
            </Card>
          )}
          <VStack gap={0} className="attachment-cell__copy">
            <Text weight="medium" maxLines={1}>
              {item.name}
            </Text>
            <Text type="supporting" maxLines={1}>
              {item.mime_type} · {formatBytes(item.size)}
            </Text>
          </VStack>
        </HStack>
      ),
    },
    {
      key: "references",
      header: "关联",
      cell: (item) =>
        item.references?.length ? (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Link2 aria-hidden="true" />}
            onClick={() => setPreview(item)}
          >
            {item.references.length} 处
          </Button>
        ) : (
          <Text type="supporting">未关联</Text>
        ),
    },
    {
      key: "uploader",
      header: "上传者",
      hideBelow: "desktop",
      cell: (item) =>
        typeof item.uploader === "string"
          ? item.uploader
          : item.uploader?.nickname || "—",
    },
    {
      key: "created_at",
      header: "上传时间",
      sortable: true,
      hideBelow: "tablet",
      cell: (item) => formatDate(item.created_at),
    },
    {
      key: "actions",
      header: "操作",
      align: "right",
      width: 180,
      cell: (item) => (
        <HStack gap={0.5} justify="end" className="table-actions">
          <Button
            size="icon"
            variant="ghost"
            title="预览"
            onClick={() => setPreview(item)}
          >
            <Eye />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="复制地址"
            onClick={() => void copy(item.url)}
          >
            <Copy />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            title="重命名"
            onClick={() => {
              setRenaming(item);
              setName(item.name);
            }}
          >
            <Pencil />
          </Button>
        </HStack>
      ),
    },
  ];
  const deleteRefs =
    deleting && deleting !== "batch" ? (deleting.references ?? []) : [];
  const deleteName = deleting && deleting !== "batch" ? deleting.name : "";
  return (
    <>
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        multiple
        onChange={(event) => void uploadFiles(event.target.files)}
      />
      {uploads.length > 0 && (
        <Card padding={4} className="upload-queue">
          <VStack gap={3}>
            {uploads.map((item) => (
              <VStack gap={1} key={item.name}>
                <HStack justify="between" gap={3} align="center">
                  <Text weight="medium" maxLines={1}>
                    {item.name}
                  </Text>
                  <Text type="supporting">
                    {item.error || `${item.progress}%`}
                  </Text>
                </HStack>
                <ProgressBar
                  label={`${item.name} 上传进度`}
                  isLabelHidden
                  max={100}
                  value={item.progress}
                  variant={item.error ? "error" : "accent"}
                />
              </VStack>
            ))}
          </VStack>
        </Card>
      )}
      <DataTable
        toolbarStart={
          <Button
            leftIcon={<UploadCloud />}
            onClick={() => inputRef.current?.click()}
          >
            上传附件
          </Button>
        }
        toolbarEnd={
          selected.size ? (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 />}
              onClick={() => {
                const item = list.data?.items.find((entry) =>
                  selected.has(entry.id),
                );
                setDeleting(selected.size === 1 && item ? item : "batch");
              }}
            >
              删除所选 ({selected.size})
            </Button>
          ) : undefined
        }
        columns={columns}
        search={{
          value: search,
          onChange: setSearch,
          onSubmit: () => update({ search: search.trim() }, true),
          placeholder: "搜索附件名称…",
        }}
        headerActions={{
          name: (
            <Popover
              label="类型筛选"
              padding={3}
              content={
                <FilterSelect
                  label="类型筛选"
                  value={String(query.type ?? "")}
                  onChange={(value) => update({ type: value } as never, true)}
                  width={200}
                  options={[
                    { value: "", label: "全部类型" },
                    { value: "image", label: "图片" },
                    { value: "document", label: "文档" },
                    { value: "other", label: "其他" },
                  ]}
                />
              }
            >
              <IconButton
                label="类型筛选"
                variant="ghost"
                size="sm"
                icon={<File aria-hidden="true" size={16} />}
              />
            </Popover>
          ),
          references: (
            <Popover
              label="关联筛选"
              padding={3}
              content={
                <FilterSelect
                  label="关联筛选"
                  value={String(query.referenced ?? "")}
                  onChange={(value) => update({ referenced: value } as never, true)}
                  width={200}
                  options={[
                    { value: "", label: "全部关联" },
                    { value: "true", label: "已关联" },
                    { value: "false", label: "未关联" },
                  ]}
                />
              }
            >
              <IconButton
                label="关联筛选"
                variant="ghost"
                size="sm"
                icon={<Link2 aria-hidden="true" size={16} />}
              />
            </Popover>
          ),
        }}
        data={list.data?.items ?? []}
        rowKey={(item) => item.id}
        loading={list.isLoading}
        error={list.isError ? messageFromError(list.error) : null}
        onRetry={() => void list.refetch()}
        selectedKeys={selected}
        onSelectionChange={setSelected}
        emptyTitle="附件库为空"
        emptyDescription="使用上方按钮上传图片或文件。"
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
      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.name || "附件预览"}
        size="lg"
      >
        <VStack gap={4} className="attachment-preview">
          {preview?.mime_type.startsWith("image/") ? (
            <img className="attachment-preview__image" src={preview.url} alt={preview.name} />
          ) : (
            <Card variant="muted" padding={5}>
              <VStack gap={3} hAlign="center">
                <Icon icon={File} size="lg" color="secondary" />
                <a href={preview?.url} target="_blank" rel="noreferrer">
                  在新窗口打开文件
                </a>
              </VStack>
            </Card>
          )}
          <MetadataList>
            <MetadataListItem label="地址">{preview?.url}</MetadataListItem>
            <MetadataListItem label="类型">{preview?.mime_type}</MetadataListItem>
            <MetadataListItem label="大小">
              {formatBytes(preview?.size)}
            </MetadataListItem>
          </MetadataList>
          <VStack gap={2}>
            <Text type="label">关联对象</Text>
            {preview?.references?.length ? (
              <List hasDividers density="compact" edge="flush">
                {preview.references.map((ref) => (
                  <ListItem
                    key={`${ref.type}-${ref.id}`}
                    label={ref.title}
                    description={ref.type}
                    href={ref.url}
                  />
                ))}
              </List>
            ) : (
              <Text type="body" color="secondary">
                此附件未关联内容。
              </Text>
            )}
          </VStack>
        </VStack>
      </Modal>
      <Modal
        open={renaming !== null}
        onClose={() => !rename.isPending && setRenaming(null)}
        title="重命名附件"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRenaming(null)}>
              取消
            </Button>
            <Button
              loading={rename.isPending}
              disabled={!name.trim()}
              onClick={() => rename.mutate()}
            >
              保存
            </Button>
          </>
        }
      >
        <TextInput
          label="文件名"
          value={name}
          onChange={setName}
          width="100%"
        />
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => !remove.isPending && setDeleting(null)}
        onConfirm={() => remove.mutateAsync()}
        loading={remove.isPending}
        title={
          deleting === "batch"
            ? `删除所选 ${selected.size} 个附件？`
            : `删除“${deleteName}”？`
        }
        description={
          deleteRefs.length
            ? `该附件正在被 ${deleteRefs.length} 个对象使用，删除将产生失效链接。`
            : "删除后文件地址将永久失效。"
        }
        impact={
          deleteRefs.length ? (
            <ul>
              {deleteRefs.slice(0, 5).map((ref) => (
                <li key={`${ref.type}-${ref.id}`}>
                  {ref.type}：{ref.title}
                </li>
              ))}
            </ul>
          ) : undefined
        }
        confirmLabel="确认删除"
      />
    </>
  );
}
