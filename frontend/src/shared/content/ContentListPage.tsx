import { DeleteSelection } from "../resources/DeleteSelection";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Edit3, Plus, Power } from "lucide-react";
import { Button, LinkButton } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../ui/DataTable";
import { useToast } from "../ui/Toast";
import {
  useResourceList,
  publicationOptions,
} from "../resources/useResourceList";
import { TableActions } from "../ui/TableCells";
import { apiClient } from "../api/admin/client";
import { messageFromError } from "../utils/normalize";
import type { EntityId } from "../types/content";

interface Identified {
  id: EntityId;
  status?: string;
}
export interface ContentListPageProps<T extends Identified> {
  singular: string;
  endpoint: string;
  queryKey: string;
  listKeys: readonly string[];
  columns: DataTableColumn<T>[];
  newPath: string;
  editPath: (item: T) => string;
}

/** 共用文章和动态的分页、筛选与批量操作流程，具体列和请求由页面配置 */
export function ContentListPage<T extends Identified>({
  singular,
  endpoint,
  queryKey,
  listKeys,
  columns,
  newPath,
  editPath,
}: ContentListPageProps<T>) {
  const { tableProps, selected, setSelected, refresh } = useResourceList<T>({
    queryKey,
    endpoint,
    listKeys,
    searchPlaceholder: `搜索${singular}…`,
    statusOptions: publicationOptions,
  });
  const [confirm, setConfirm] = useState<T | "batch" | null>(null);
  const [statusItem, setStatusItem] = useState<T | null>(null);
  const { toast } = useToast();
  const remove = useMutation({
    mutationFn: () =>
      confirm === "batch"
        ? apiClient.delete<unknown, { ids: EntityId[] }>(endpoint, {
            body: { ids: [...selected] as EntityId[] },
          })
        : apiClient.delete<unknown>(`${endpoint}/${confirm && confirm.id}`),
    onSuccess: async () => {
      await refresh();
      toast({ tone: "success", title: `${singular}已删除` });
      setConfirm(null);
      setSelected(new Set());
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "删除失败",
        description: messageFromError(error),
      }),
  });
  const toggle = useMutation({
    mutationFn: (item: T) =>
      apiClient.patch<T, { status: string }>(`${endpoint}/${item.id}/status`, {
        status: item.status === "published" ? "offline" : "published",
      }),
    onSuccess: async () => {
      await refresh();
      toast({ tone: "success", title: "发布状态已更新" });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "操作失败",
        description: messageFromError(error),
      }),
  });
  const actionColumn: DataTableColumn<T> = {
    key: "actions",
    header: "操作",
    width: 120,
    align: "right",
    cell: (item) => (
      <TableActions>
        <Button
          variant="ghost"
          size="icon"
          title={item.status === "published" ? "下架" : "发布"}
          onClick={() => setStatusItem(item)}
        >
          <Power />
        </Button>
        <LinkButton
          size="icon"
          variant="ghost"
          to={editPath(item)}
          leftIcon={<Edit3 />}
        >
          编辑
        </LinkButton>
      </TableActions>
    ),
  };
  return (
    <>
      <DataTable
        {...tableProps}
        title={`${singular}管理`}
        toolbarStart={
          <LinkButton to={newPath} leftIcon={<Plus aria-hidden="true" />}>
            {`新增${singular}`}
          </LinkButton>
        }
        toolbarEnd={
          <DeleteSelection
            rows={tableProps.data}
            selected={selected}
            onDelete={setConfirm}
          />
        }
        columns={[...columns, actionColumn]}
        emptyTitle={`暂无${singular}`}
        emptyDescription={`使用上方按钮创建第一条${singular}。`}
      />
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => !remove.isPending && setConfirm(null)}
        onConfirm={() => remove.mutateAsync()}
        loading={remove.isPending}
        title={`删除${confirm === "batch" ? `所选 ${selected.size} 条${singular}` : `这条${singular}`}？`}
        description="删除后可能无法恢复，且会解除相关附件关联。"
        confirmLabel="确认删除"
      />
      <ConfirmDialog
        open={statusItem !== null}
        onClose={() => !toggle.isPending && setStatusItem(null)}
        onConfirm={async () => {
          if (statusItem) await toggle.mutateAsync(statusItem);
          setStatusItem(null);
        }}
        loading={toggle.isPending}
        danger={statusItem?.status === "published"}
        title={
          statusItem?.status === "published"
            ? `下架这条${singular}？`
            : `发布这条${singular}？`
        }
        description="状态变更会立即影响前台内容可见性。"
        confirmLabel="确认变更"
      />
    </>
  );
}
