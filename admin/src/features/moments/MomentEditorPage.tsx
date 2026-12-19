import { useEffect, useState, type FormEvent } from "react";
import { createRandomId } from "../../shared/utils/randomId";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save, Send } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, LinkButton } from "../../shared/ui/Button";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import {
  MarkdownEditor,
  type AttachmentLibraryItem,
} from "../../shared/editor";
import { PageHeader } from "../../shared/ui/PageHeader";
import { ErrorState, LoadingState } from "../../shared/ui/States";
import { useToast } from "../../shared/ui/Toast";
import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import type { ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/VStack";
import { apiClient } from "../../shared/api/api";
import { messageFromError, normalizePage } from "../../shared/utils/normalize";
import type {
  Attachment,
  Moment,
  PublishStatus,
} from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";

export function MomentEditorPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState("");
  const [status, setStatus] = useState<PublishStatus>("draft");
  const [visibility, setVisibility] = useState<Moment["visibility"]>("public");
  const [publishedAt, setPublishedAt] = useState("");
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [error, setError] = useState("");
  const [relationKey] = useState(createRandomId);
  const detail = useQuery({
    queryKey: ["moment", id],
    enabled: editing,
    queryFn: ({ signal }) =>
      apiClient.get<Moment>(`${apiPaths.moments}/${id}`, { signal }),
  });
  const attachments = useQuery({
    queryKey: ["attachments", "editor"],
    queryFn: async ({ signal }) =>
      normalizePage<Attachment>(
        await apiClient.get<unknown>(apiPaths.attachments, {
          query: { page: 1, size: 100 },
          signal,
        }),
        ["items", "attachments", "files"],
        { page: 1, size: 100 },
      ).items,
  });
  useEffect(() => {
    if (!detail.data) return;
    setContent(detail.data.content);
    setSaved(detail.data.content);
    setStatus(detail.data.status);
    setVisibility(detail.data.visibility);
    setPublishedAt(detail.data.published_at?.slice(0, 16) ?? "");
  }, [detail.data]);
  const save = useMutation({
    mutationFn: (nextStatus?: PublishStatus) => {
      const payload = {
        content,
        status: nextStatus ?? status,
        visibility,
        published_at: publishedAt || null,
        attachment_relation_key: relationKey,
      };
      return editing
        ? apiClient.put<Moment, typeof payload>(
            `${apiPaths.moments}/${id}`,
            payload,
          )
        : apiClient.post<Moment, typeof payload>(apiPaths.moments, payload);
    },
    onSuccess: async (data) => {
      setSaved(content);
      await queryClient.invalidateQueries({ queryKey: ["moments"] });
      toast({
        tone: "success",
        title: data.status === "published" ? "动态已发布" : "动态已保存",
      });
      if (!editing) navigate(`/moments/${data.id}/edit`, { replace: true });
    },
    onError: (reason) =>
      toast({
        tone: "error",
        title: "保存失败",
        description: messageFromError(reason),
      }),
  });
  // 阻止空正文提交，可指定目标状态覆盖当前保存状态
  function persist(nextStatus?: PublishStatus) {
    if (!content.trim()) {
      setError("请输入动态正文");
      return;
    }
    setError("");
    save.mutate(nextStatus);
  }
  const library: AttachmentLibraryItem[] = (attachments.data ?? []).map(
    (item) => ({
      id: String(item.id),
      name: item.name,
      url: item.url,
      mimeType: item.mime_type,
      size: item.size,
    }),
  );
  if (detail.isLoading) return <LoadingState />;
  if (detail.isError)
    return (
      <ErrorState
        description={messageFromError(detail.error)}
        onRetry={() => void detail.refetch()}
      />
    );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    persist("draft");
  }

  return (
    <form className="editor-page moment-editor-page" onSubmit={submit}>
      <PageHeader
        title={editing ? "编辑动态" : "新建动态"}
        breadcrumbs={[
          { label: "动态管理", href: "/moments" },
          { label: editing ? "编辑" : "新建" },
        ]}
        actions={
          <>
            <LinkButton
              to="/moments"
              variant="ghost"
              leftIcon={<ArrowLeft aria-hidden="true" />}
            >
              返回列表
            </LinkButton>
            <Button
              variant="outline"
              type="submit"
              loading={save.isPending}
              leftIcon={<Save aria-hidden="true" />}
            >
              保存草稿
            </Button>
            <Button
              type="button"
              loading={save.isPending}
              leftIcon={<Send aria-hidden="true" />}
              onClick={() => {
                if (!content.trim()) {
                  setError("请输入动态正文");
                  return;
                }
                setPublishConfirm(true);
              }}
            >
              发布
            </Button>
          </>
        }
      />
      <section className="editor-layout moment-editor-layout">
        <VStack gap={4} className="editor-main">
          <MarkdownEditor
            value={content}
            savedValue={saved}
            onChange={setContent}
            label="动态正文"
            error={error}
            minHeight={480}
            owner={{ type: "moment", id, relationKey }}
            attachmentLibrary={{
              items: library,
              loading: attachments.isLoading,
              error: attachments.isError
                ? messageFromError(attachments.error)
                : null,
              onRefresh: () => void attachments.refetch(),
            }}
          />
        </VStack>
        <VStack gap={4} className="editor-aside moment-editor-settings">
          <VStack as="section" gap={3} className="editor-section">
            <Heading level={2}>发布设置</Heading>
            <Selector
              label="状态"
              value={status}
              options={[
                { value: "draft", label: "草稿" },
                { value: "published", label: "已发布" },
                { value: "scheduled", label: "定时发布" },
                { value: "offline", label: "已下架" },
              ]}
              onChange={(value) =>
                setStatus((value ?? "draft") as PublishStatus)
              }
              width="100%"
            />
            <Selector
              label="可见性"
              value={visibility}
              options={[
                { value: "public", label: "公开" },
                { value: "unlisted", label: "不公开列出" },
                { value: "private", label: "私密" },
              ]}
              onChange={(value) =>
                setVisibility((value ?? "public") as Moment["visibility"])
              }
              width="100%"
            />
            <DateTimeInput
              label="发布时间"
              value={
                (publishedAt || undefined) as ISODateTimeString | undefined
              }
              onChange={(value) => setPublishedAt(value ?? "")}
              hasClear
              width="100%"
            />
          </VStack>
        </VStack>
      </section>
      <ConfirmDialog
        open={publishConfirm}
        onClose={() => !save.isPending && setPublishConfirm(false)}
        onConfirm={async () => {
          await save.mutateAsync("published");
          setPublishConfirm(false);
        }}
        loading={save.isPending}
        danger={false}
        title="发布这条动态？"
        description="发布后将按当前可见性设置出现在前台。"
        confirmLabel="确认发布"
      />
    </form>
  );
}
