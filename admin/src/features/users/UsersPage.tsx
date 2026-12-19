import { useEffect, useMemo, useState, type Key } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Power, Trash2, Users } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../shared/ui/DataTable";
import { FilterSelect } from "../../shared/ui/FilterBar";
import { Modal } from "../../shared/ui/Modal";
import { Pagination } from "../../shared/ui/Pagination";
import { useToast } from "../../shared/ui/Toast";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useListParams } from "../../shared/hooks/useListParams";
import { apiClient } from "../../shared/api/api";
import { formatDate } from "../../shared/utils/format";
import {
  getFieldErrors,
  messageFromError,
  normalizePage,
} from "../../shared/utils/normalize";
import type { EntityId, UserSummary } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";
import { StatusBadge } from "../../shared/content/status";

interface UserForm {
  username: string;
  nickname: string;
  email: string;
  role: string;
  status: string;
  password: string;
  avatar: string;
}
const emptyForm: UserForm = {
  username: "",
  nickname: "",
  email: "",
  role: "editor",
  status: "active",
  password: "",
  avatar: "",
};

export function UsersPage() {
  const { query, update } = useListParams();
  const [search, setSearch] = useState(query.search ?? "");
  const [selected, setSelected] = useState<Set<Key>>(new Set());
  const [editing, setEditing] = useState<UserSummary | "new" | null>(null);
  const [deleting, setDeleting] = useState<UserSummary | "batch" | null>(null);
  const [statusUser, setStatusUser] = useState<UserSummary | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();
  const { toast } = useToast();
  useEffect(() => setSearch(query.search ?? ""), [query.search]);

  const list = useQuery({
    queryKey: ["users", query],
    queryFn: async ({ signal }) =>
      normalizePage<UserSummary>(
        await apiClient.get<unknown>(apiPaths.users, { query, signal }),
        ["items", "users"],
        { page: query.page, size: query.size },
      ),
    placeholderData: (value) => value,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["users"] });
  const save = useMutation({
    mutationFn: () => {
      const payload: Partial<UserForm> = { ...form };
      if (editing !== "new" && !payload.password) delete payload.password;
      return editing === "new"
        ? apiClient.post<UserSummary, Partial<UserForm>>(
            apiPaths.users,
            payload,
          )
        : apiClient.put<UserSummary, Partial<UserForm>>(
            `${apiPaths.users}/${editing?.id}`,
            payload,
          );
    },
    onSuccess: async () => {
      await refresh();
      toast({
        tone: "success",
        title: editing === "new" ? "用户已创建" : "用户已更新",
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
    mutationFn: () =>
      deleting === "batch"
        ? apiClient.delete<unknown, { ids: EntityId[] }>(apiPaths.users, {
            body: { ids: [...selected] as EntityId[] },
          })
        : apiClient.delete<unknown>(
            `${apiPaths.users}/${deleting && deleting.id}`,
          ),
    onSuccess: async () => {
      await refresh();
      toast({ tone: "success", title: "删除成功" });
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
    mutationFn: (user: UserSummary) =>
      apiClient.patch<UserSummary, { status: string }>(
        `${apiPaths.users}/${user.id}/status`,
        { status: user.status === "active" ? "disabled" : "active" },
      ),
    onSuccess: async () => {
      await refresh();
      toast({ tone: "success", title: "用户状态已更新" });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "状态更新失败",
        description: messageFromError(error),
      }),
  });

  function open(user: UserSummary | "new") {
    setEditing(user);
    setErrors({});
    setForm(
      user === "new"
        ? emptyForm
        : {
            username: user.username ?? "",
            nickname: user.nickname,
            email: user.email,
            role: user.role,
            status: user.status,
            password: "",
            avatar: user.avatar ?? "",
          },
    );
  }
  function submit() {
    const next: Record<string, string> = {};
    if (!form.username.trim()) next.username = "请输入用户名";
    if (!form.nickname.trim()) next.nickname = "请输入昵称";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "请输入有效邮箱";
    if (editing === "new" && form.password.length < 8)
      next.password = "初始密码至少 8 位";
    if (editing !== "new" && form.password && form.password.length < 8)
      next.password = "新密码至少 8 位";
    setErrors(next);
    if (!Object.keys(next).length) save.mutate();
  }

  const columns = useMemo<DataTableColumn<UserSummary>[]>(
    () => [
      {
        key: "nickname",
        header: "用户",
        cell: (user) => (
          <HStack gap={3} align="center" className="user-cell">
            <Avatar
              name={user.nickname}
              src={user.avatar}
              size="md"
              tooltip={false}
            />
            <VStack gap={0}>
              <Text weight="medium">{user.nickname}</Text>
              <Text type="supporting">@{user.username || user.id}</Text>
            </VStack>
          </HStack>
        ),
      },
      {
        key: "email",
        header: "邮箱",
        hideBelow: "tablet",
        cell: (user) => user.email,
      },
      {
        key: "role",
        header: "角色",
        cell: (user) => <Text type="supporting">{user.role}</Text>,
      },
      {
        key: "status",
        header: "状态",
        cell: (user) => <StatusBadge status={user.status} />,
      },
      {
        key: "created_at",
        header: "创建时间",
        sortable: true,
        hideBelow: "desktop",
        cell: (user) => formatDate(user.created_at),
      },
      {
        key: "actions",
        header: "操作",
        align: "right",
        width: 150,
        cell: (user) => (
          <HStack gap={0.5} justify="end" className="table-actions">
            <Button
              size="icon"
              variant="ghost"
              title={user.status === "active" ? "禁用" : "启用"}
              onClick={() => setStatusUser(user)}
            >
              <Power />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              title="编辑"
              onClick={() => open(user)}
            >
              <Edit3 />
            </Button>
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
          <Button leftIcon={<Plus />} onClick={() => open("new")}>
            新增用户
          </Button>
        }
        toolbarEnd={
          selected.size ? (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 />}
              onClick={() => {
                const user = list.data?.items.find((item) =>
                  selected.has(item.id),
                );
                setDeleting(selected.size === 1 && user ? user : "batch");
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
          placeholder: "搜索昵称、用户名或邮箱…",
        }}
        headerActions={{
          role: (
            <Popover
              label="角色筛选"
              padding={3}
              content={
                <FilterSelect
                  label="角色筛选"
                  value={String(query.role ?? "")}
                  onChange={(value) => update({ role: value } as never, true)}
                  width={200}
                  options={[
                    { value: "", label: "全部角色" },
                    { value: "admin", label: "管理员" },
                    { value: "editor", label: "编辑" },
                  ]}
                />
              }
            >
              <IconButton
                label="角色筛选"
                variant="ghost"
                size="sm"
                icon={<Users aria-hidden="true" size={16} />}
              />
            </Popover>
          ),
        }}
        data={list.data?.items ?? []}
        rowKey={(user) => user.id}
        loading={list.isLoading}
        error={list.isError ? messageFromError(list.error) : null}
        onRetry={() => void list.refetch()}
        selectedKeys={selected}
        onSelectionChange={setSelected}
        statusFilter={{
          value: query.status ?? "",
          onChange: (value) => update({ status: value }, true),
          options: [
            { value: "", label: "全部状态" },
            { value: "active", label: "已启用" },
            { value: "disabled", label: "已禁用" },
          ],
        }}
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
        emptyTitle="暂无用户"
        emptyDescription="创建首个可登录的管理账号。"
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
        open={editing !== null}
        onClose={() => !save.isPending && setEditing(null)}
        title={editing === "new" ? "新增用户" : "编辑用户"}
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
          {(
            [
              ["username", "用户名", "text"],
              ["nickname", "昵称", "text"],
              ["email", "邮箱", "email"],
              ["avatar", "头像地址", "url"],
              [
                "password",
                editing === "new" ? "初始密码" : "重置密码",
                "password",
              ],
            ] as const
          ).map(([key, label, type]) => (
            <TextInput
              key={key}
              label={label}
              type={type}
              value={form[key]}
              onChange={(value) =>
                setForm((current) => ({ ...current, [key]: value }))
              }
              isRequired={["username", "nickname", "email"].includes(key)}
              status={
                errors[key]
                  ? { type: "error", message: errors[key] }
                  : undefined
              }
              description={
                key === "password" && editing !== "new"
                  ? "留空表示不修改密码。"
                  : undefined
              }
              width="100%"
            />
          ))}
          <Selector
            label="角色"
            value={form.role}
            options={[
              { value: "admin", label: "管理员" },
              { value: "editor", label: "编辑" },
            ]}
            onChange={(value) =>
              setForm((current) => ({ ...current, role: value ?? "editor" }))
            }
            width="100%"
          />
          <Selector
            label="状态"
            value={form.status}
            options={[
              { value: "active", label: "启用" },
              { value: "disabled", label: "禁用" },
            ]}
            onChange={(value) =>
              setForm((current) => ({ ...current, status: value ?? "active" }))
            }
            width="100%"
          />
        </Grid>
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => !remove.isPending && setDeleting(null)}
        onConfirm={() => remove.mutateAsync()}
        loading={remove.isPending}
        title={
          deleting === "batch"
            ? `删除 ${selected.size} 个用户？`
            : "删除该用户？"
        }
        description="用户删除后可能影响文章作者、审计记录和附件归属。服务端应拒绝删除当前登录用户及最后一个管理员。"
        confirmLabel="确认删除"
      />
      <ConfirmDialog
        open={statusUser !== null}
        onClose={() => !toggle.isPending && setStatusUser(null)}
        onConfirm={async () => {
          if (statusUser) await toggle.mutateAsync(statusUser);
          setStatusUser(null);
        }}
        loading={toggle.isPending}
        danger={statusUser?.status === "active"}
        title={
          statusUser?.status === "active" ? "禁用该用户？" : "启用该用户？"
        }
        description={
          statusUser?.status === "active"
            ? "禁用后该用户将无法继续登录管理端。"
            : "启用后该用户将恢复其角色对应的管理权限。"
        }
        confirmLabel="确认变更"
      />
    </>
  );
}
