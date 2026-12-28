import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/VStack";
import { apiClient } from "../../../shared/api/admin/client";
import { apiPaths } from "../../../shared/api/admin/paths";
import { ContentEditorHeader } from "../../../shared/content/EditorHeader";
import {
  EditorData,
  syncSavedDocument,
  MarkdownEditor,
  PublicationFields,
} from "../../../shared/editor";
import type { Moment, PublishStatus } from "../../../shared/types/content";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { useToast } from "../../../shared/ui/Toast";
import {
  apiDateTimeToLocalInput,
  localInputToApiDateTime,
} from "../../../shared/utils/dateTime";
import { formatDate } from "../../../shared/utils/format";
import { messageFromError } from "../../../shared/utils/normalize";
import { createRandomId } from "../../../shared/utils/randomId";

function momentToForm(moment?: Moment) {
  return {
    content: moment?.content ?? "",
    status: moment?.status ?? "draft",
    visibility: moment?.visibility ?? "public",
    published_at: apiDateTimeToLocalInput(moment?.published_at),
  };
}

export function MomentEditorPage() {
  const { id } = useParams();
  return (
    <EditorData resource="moments" id={id}>
      {(moment) => <MomentEditorForm key={id} id={id} moment={moment} />}
    </EditorData>
  );
}

function MomentEditorForm({ id, moment }: { id?: string; moment?: Moment }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState(() => momentToForm(moment));
  const [confirmStatus, setConfirmStatus] = useState<
    "published" | "scheduled" | null
  >(null);
  const [error, setError] = useState("");
  const [timeError, setTimeError] = useState("");
  const [relationKey] = useState(createRandomId);

  const save = useMutation({
    onMutate: () => form,
    mutationFn: (status: PublishStatus) => {
      const payload = {
        ...form,
        status,
        published_at: localInputToApiDateTime(form.published_at),
        attachment_relation_key: relationKey,
      };
      return id
        ? apiClient.put<Moment>(`${apiPaths.moments}/${id}`, payload)
        : apiClient.post<Moment>(apiPaths.moments, payload);
    },
    onSuccess: async (data, _status, submitted) => {
      setForm((current) =>
        current === submitted ? momentToForm(data) : current,
      );
      await syncSavedDocument(queryClient, "moments", data);
      toast({
        tone: "success",
        title: data.status === "published" ? "动态已发布" : "动态已保存",
      });
      if (!id) navigate(`/moments/${data.id}/edit`, { replace: true });
    },
    onError: (reason) =>
      toast({
        tone: "error",
        title: "保存失败",
        description: messageFromError(reason),
      }),
  });

  function persist(status: PublishStatus) {
    const contentError = !form.content.trim() ? "请输入动态正文" : "";
    const dateError =
      status === "scheduled" && !form.published_at
        ? "定时发布需要选择时间"
        : "";
    setError(contentError);
    setTimeError(dateError);
    if (contentError || dateError) return;
    if (status === "published" || status === "scheduled")
      setConfirmStatus(status);
    else save.mutate(status);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    persist(form.status);
  }

  return (
    <form className="editor-page" onSubmit={submit}>
      <ContentEditorHeader
        title={id ? "编辑动态" : "新建动态"}
        backTo="/moments"
        saving={save.isPending}
        saveLabel={
          form.status === "draft"
            ? "保存草稿"
            : form.status === "scheduled"
              ? "保存定时设置"
              : "保存"
        }
        onPublish={() => persist("published")}
      />
      <section className="editor-layout">
        <VStack gap={4} className="editor-main">
          <MarkdownEditor
            value={form.content}
            savedValue={moment?.content ?? ""}
            onChange={(content) =>
              setForm((current) => ({ ...current, content }))
            }
            ariaLabel="动态内容"
            error={error}
            minHeight={480}
            owner={{ type: "moment", id, relationKey }}
          />
        </VStack>
        <VStack as="aside" gap={4} className="editor-aside">
          <PublicationFields
            status={form.status}
            onStatusChange={(status) =>
              setForm((current) => ({ ...current, status }))
            }
            publishedAt={form.published_at}
            onTimeChange={(published_at) =>
              setForm((current) => ({ ...current, published_at }))
            }
            timeError={timeError}
          >
            <Selector
              label="可见性"
              value={form.visibility}
              options={[
                { value: "public", label: "公开" },
                { value: "unlisted", label: "不公开列出" },
                { value: "private", label: "私密" },
              ]}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  visibility: value as Moment["visibility"],
                }))
              }
              width="100%"
            />
          </PublicationFields>
        </VStack>
      </section>
      {confirmStatus && (
        <ConfirmDialog
          open
          onClose={() => setConfirmStatus(null)}
          onConfirm={async () => {
            await save.mutateAsync(confirmStatus);
            setConfirmStatus(null);
          }}
          loading={save.isPending}
          danger={false}
          title={
            confirmStatus === "scheduled"
              ? "确认定时发布这条动态？"
              : "发布这条动态？"
          }
          description={
            confirmStatus === "scheduled"
              ? `动态将在 ${formatDate(form.published_at)} 按当前可见性设置发布。`
              : "发布后将按当前可见性设置展示。"
          }
          confirmLabel={
            confirmStatus === "scheduled" ? "确认定时发布" : "确认发布"
          }
        />
      )}
    </form>
  );
}
