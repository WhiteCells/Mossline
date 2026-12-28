import { DeleteSelection } from "../../shared/resources/DeleteSelection";
import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Edit3, Plus, Power, Users } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "../../shared/ui/DataTable";
import { TableFilter } from "../../shared/ui/TableFilter";
import { Modal } from "../../shared/ui/Modal";
import { useToast } from "../../shared/ui/Toast";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Grid } from "@astryxdesign/core/Grid";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  useResourceList,
  activationOptions,
} from "../../shared/resources/useResourceList";
import { PrimaryCell, TableActions } from "../../shared/ui/TableCells";
import { apiClient } from "../../shared/api/admin/client";
import { formatDate } from "../../shared/utils/format";
import { getFieldErrors, messageFromError } from "../../shared/utils/normalize";
import type { EntityId, UserSummary } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/admin/paths";
import { StatusBadge } from "../../shared/content/status";

const roleOptions = [
  { value: "admin", label: "管理员" },
  { value: "editor", label: "编辑" },
  { value: "viewer", label: "只读用户" },
];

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
  const { query, update, tableProps, selected, setSelected, refresh } =
    useResourceList<UserSummary>({
      queryKey: "users",
      endpoint: apiPaths.users,
      listKeys: ["items", "users"],
      searchPlaceholder: "搜索昵称、用户名或邮箱…",
      statusOptions: activationOptions,
    });
  const [editing, setEditing] = useState<UserSummary | "new" | null>(null);
  const [deleting, setDeleting] = useState<UserSummary | "batch" | null>(null);
  const [statusUser, setStatusUser] = useState<UserSummary | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();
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
          <PrimaryCell
            title={user.nickname}
            detail={`@${user.username || user.id}`}
            leading={
              <Avatar
                name={user.nickname}
                src={user.avatar}
                size="md"
                tooltip={false}
              />
            }
          />
        ),
      },
      {
        key: "email",
        header: "邮箱",
        cell: (user) => user.email,
      },
      {
        key: "role",
        header: "角色",
        cell: (user) => (
          <Text type="supporting">
            {roleOptions.find((option) => option.value === user.role)?.label ??
              user.role}
          </Text>
        ),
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
        cell: (user) => formatDate(user.created_at),
      },
      {
        key: "actions",
        header: "操作",
        align: "right",
        width: 150,
        cell: (user) => (
          <TableActions>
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
          </TableActions>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <DataTable
        {...tableProps}
        title="用户管理"
        toolbarStart={
          <Button leftIcon={<Plus />} onClick={() => open("new")}>
            新增用户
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
        headerActions={{
          role: (
            <TableFilter
              label="角色筛选"
              icon={Users}
              value={String(query.role ?? "")}
              onChange={(value) => update({ role: value }, true)}
              options={[{ value: "", label: "全部角色" }, ...roleOptions]}
            />
          ),
        }}
        emptyTitle="暂无用户"
        emptyDescription="创建首个可登录的管理账号。"
      />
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
            options={roleOptions}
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
        description="用户删除后可能影响文章作者、审计记录和附件归属。不能删除当前登录用户或最后一个管理员。"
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
