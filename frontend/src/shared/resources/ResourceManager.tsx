import { DeleteSelection } from "./DeleteSelection";
import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Edit3, Plus, Power } from "lucide-react";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../ui/DataTable";
import { Modal } from "../ui/Modal";
import { useToast } from "../ui/Toast";
import { Grid } from "@astryxdesign/core/Grid";
import { useResourceList, activationOptions } from "./useResourceList";
import { PrimaryCell, TableActions } from "../ui/TableCells";
import { apiClient } from "../api/admin/client";
import { formatDate } from "../utils/format";
import { getFieldErrors, messageFromError } from "../utils/normalize";
import type { EntityId } from "../types/content";
import { StatusBadge } from "../content/status";

import { ResourceFormField } from "./ResourceFormField";
import type {
  FormRecord,
  ManagedResource,
  ResourceField,
} from "./resourceTypes";
export type { ManagedResource, ResourceField } from "./resourceTypes";

export interface ResourceManagerProps<T extends ManagedResource> {
  endpoint: string;
  queryKey: string;
  singular: string;
  fields: ResourceField[];
  listKeys: readonly string[];
  createInitial: FormRecord;
  toForm: (item: T) => FormRecord;
  extraColumns?: DataTableColumn<T>[];
  impact?: (item: T) => ReactNode;
}

/** 按字段配置组织通用资源的筛选、编辑、启停和删除流程，并统一刷新列表缓存 */
export function ResourceManager<T extends ManagedResource>({
  endpoint,
  queryKey,
  singular,
  fields,
  listKeys,
  createInitial,
  toForm,
  extraColumns = [],
  impact,
}: ResourceManagerProps<T>) {
  const { tableProps, selected, setSelected, refresh } = useResourceList<T>({
    queryKey,
    endpoint,
    listKeys,
    searchPlaceholder: `搜索${singular}…`,
    statusOptions: activationOptions,
    defaultOrder: "asc",
  });
  const [editing, setEditing] = useState<T | null | "new">(null);
  const [deleting, setDeleting] = useState<T | "batch" | null>(null);
  const [statusItem, setStatusItem] = useState<T | null>(null);
  const [values, setValues] = useState<FormRecord>(createInitial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const save = useMutation({
    mutationFn: () =>
      editing === "new"
        ? apiClient.post<T, FormRecord>(endpoint, values)
        : apiClient.put<T, FormRecord>(`${endpoint}/${editing?.id}`, values),
    onSuccess: async () => {
      await refresh();
      toast({
        tone: "success",
        title: `${singular}${editing === "new" ? "已创建" : "已更新"}`,
      });
      setEditing(null);
    },
    onError: (error) => {
      setErrors(getFieldErrors(error));
      toast({
        tone: "error",
        title: "保存失败",
        description: messageFromError(error),
      });
    },
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (deleting === "batch")
        return apiClient.delete<unknown, { ids: EntityId[] }>(endpoint, {
          body: { ids: [...selected] as EntityId[] },
        });
      if (deleting)
        return apiClient.delete<unknown>(`${endpoint}/${deleting.id}`);
    },
    onSuccess: async () => {
      await refresh();
      toast({
        tone: "success",
        title: `${deleting === "batch" ? "批量删除" : "删除"}成功`,
      });
      setDeleting(null);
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
      apiClient.patch<T, { activate: boolean }>(
        `${endpoint}/${item.id}/status`,
        { activate: !item.activate },
      ),
    onSuccess: async (_, item) => {
      await refresh();
      toast({
        tone: "success",
        title: `${item.name}已${item.activate ? "禁用" : "启用"}`,
      });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "状态更新失败",
        description: messageFromError(error),
      }),
  });

  function openEditor(item: T | "new") {
    setEditing(item);
    setValues(item === "new" ? createInitial : toForm(item));
    setErrors({});
  }

  // 先执行必填和字段自定义校验，再提交当前表单
  function submit() {
    const nextErrors: Record<string, string> = {};
    fields.forEach((field) => {
      const value = values[field.name];
      if (
        field.required &&
        (value === undefined || String(value).trim() === "")
      )
        nextErrors[field.name] = `请填写${field.label}`;
      const custom =
        value !== undefined ? field.validate?.(value, values) : undefined;
      if (custom) nextErrors[field.name] = custom;
    });
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) save.mutate();
  }

  const deletingItem: T | null =
    deleting !== null && deleting !== "batch" ? deleting : null;

  const columns: DataTableColumn<T>[] = [
    {
      key: "name",
      header: "名称",
      cell: (item) => (
        <PrimaryCell title={item.name} detail={`ID: ${item.id}`} />
      ),
    },
    ...extraColumns,
    ...(fields.some((field) => field.name === "sort")
      ? [
          {
            key: "sort",
            header: "排序",
            sortable: true,
            width: 88,
            cell: (item: T) => item.sort,
          },
        ]
      : []),
    {
      key: "status",
      header: "状态",
      width: 100,
      cell: (item) =>
        item.activate === undefined ? null : (
          <StatusBadge status={item.activate ? "active" : "disabled"} />
        ),
    },
    {
      key: "updated_at",
      header: "更新时间",
      sortable: true,
      cell: (item) => formatDate(item.updated_at || item.created_at),
    },
    {
      key: "actions",
      header: "操作",
      width: 106,
      align: "right",
      cell: (item) => (
        <TableActions>
          {item.activate !== undefined && (
            <Button
              size="icon"
              variant="ghost"
              title={item.activate ? "禁用" : "启用"}
              onClick={() => setStatusItem(item)}
            >
              <Power />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            title="编辑"
            onClick={() => openEditor(item)}
          >
            <Edit3 />
          </Button>
        </TableActions>
      ),
    },
  ];

  return (
    <>
      <DataTable
        {...tableProps}
        title={`${singular}管理`}
        toolbarStart={
          <Button leftIcon={<Plus />} onClick={() => openEditor("new")}>
            {`新建${singular}`}
          </Button>
        }
        toolbarEnd={
          <DeleteSelection
            rows={tableProps.data}
            selected={selected}
            onDelete={setDeleting}
          />
        }
        columns={columns}
        emptyTitle={`暂无${singular}`}
        emptyDescription="可通过上方按钮创建第一条数据。"
      />
      <Modal
        open={editing !== null}
        onClose={() => !save.isPending && setEditing(null)}
        title={`${editing === "new" ? "新增" : "编辑"}${singular}`}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              disabled={save.isPending}
              onClick={() => setEditing(null)}
            >
              取消
            </Button>
            <Button loading={save.isPending} onClick={submit}>
              保存
            </Button>
          </>
        }
      >
        <Grid columns={{ minWidth: 240 }} gap={4}>
          {fields.map((field) => (
            <ResourceFormField
              key={field.name}
              field={field}
              value={values[field.name]}
              error={errors[field.name]}
              onChange={(value) =>
                setValues((current) => ({ ...current, [field.name]: value }))
              }
            />
          ))}
        </Grid>
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => !remove.isPending && setDeleting(null)}
        onConfirm={() => remove.mutateAsync()}
        loading={remove.isPending}
        title={
          deleting === "batch"
            ? `删除 ${selected.size} 条数据？`
            : `删除“${deletingItem?.name ?? ""}”？`
        }
        description="删除后通常无法恢复，请确认关联内容已被妥善处理。"
        impact={deletingItem ? impact?.(deletingItem) : undefined}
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
        danger={statusItem?.activate === true}
        title={`${statusItem?.activate ? "禁用" : "启用"}${singular}？`}
        description={`状态变更会立即影响“${statusItem?.name ?? ""}”在前台的可用性。`}
        confirmLabel="确认变更"
      />
    </>
  );
}
