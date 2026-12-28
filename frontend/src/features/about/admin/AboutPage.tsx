import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { PageHeader } from "../../../shared/ui/PageHeader";
import { useAuth } from "../../auth/AuthContext";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { EditorSection, MarkdownEditor } from "../../../shared/editor";
import { ContentEditorHeader } from "../../../shared/content/EditorHeader";
import { ErrorState, LoadingState } from "../../../shared/ui/States";
import { useToast } from "../../../shared/ui/Toast";
import { queryKeys } from "../../../shared/api/admin/query";
import { formatDate } from "../../../shared/utils/format";
import { messageFromError } from "../../../shared/utils/normalize";
import { createRandomId } from "../../../shared/utils/randomId";
import { getAbout, saveAbout, type AboutInput } from "./aboutApi";

export function AboutPage() {
  const [editedContent, setEditedContent] = useState<string | null>(null);
  const [confirmStatus, setConfirmStatus] = useState<
    AboutInput["status"] | null
  >(null);
  const [relationKey] = useState(createRandomId);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const canEdit = user?.role === "admin" || user?.role === "editor";
  const page = useQuery({
    queryKey: queryKeys.about,
    queryFn: ({ signal }) => getAbout(signal),
    enabled: canEdit,
    gcTime: 0,
    refetchOnReconnect: false,
  });
  const saved = page.data?.content ?? "";
  const content = editedContent ?? saved;
  const isPublished = page.data?.status === "published";
  const save = useMutation({
    mutationFn: async (input: AboutInput) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.about });
      return saveAbout(input);
    },
    onSuccess: (data, input) => {
      queryClient.setQueryData(queryKeys.about, data);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attachments.all,
      });
      // 请求期间仍可编辑，保存成功只同步本次提交的正文。
      setEditedContent((current) =>
        current === input.content ? null : current,
      );
      toast({
        tone: "success",
        title:
          data.status === "published" ? "关于页面已发布" : "关于页面已保存",
      });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "保存失败",
        description: messageFromError(error),
      }),
  });
  const saveInput = (status: AboutInput["status"]): AboutInput => ({
    content,
    status,
    attachment_relation_key: relationKey,
  });
  if (!canEdit)
    return (
      <VStack gap={3}>
        <PageHeader title="关于页面" />
        <ErrorState
          title="无法编辑关于页面"
          description="仅管理员和编辑可管理关于页面。"
        />
      </VStack>
    );
  if (page.data === undefined)
    return page.isError && !page.isFetching ? (
      <ErrorState
        title="无法加载关于页面"
        description={messageFromError(page.error)}
        onRetry={() => void page.refetch()}
      />
    ) : (
      <LoadingState />
    );
  return (
    <VStack className="editor-page">
      <ContentEditorHeader
        title="关于页面"
        saveLabel="保存草稿"
        saving={save.isPending}
        onSave={() => {
          if (isPublished) setConfirmStatus("draft");
          else save.mutate(saveInput("draft"));
        }}
        onPublish={() => setConfirmStatus("published")}
      />
      <section className="editor-layout">
        <VStack gap={0} className="editor-main">
          <MarkdownEditor
            value={content}
            savedValue={saved}
            onChange={setEditedContent}
            ariaLabel="站点介绍"
            owner={{
              type: "about",
              id: page.data?.id ? String(page.data.id) : undefined,
              relationKey,
            }}
          />
        </VStack>
        <VStack as="aside" gap={0} className="editor-aside">
          <EditorSection title="页面状态">
            <Text weight="semibold">
              {isPublished ? "已发布" : page.data ? "草稿" : "尚未保存"}
            </Text>
            <Text color="secondary">
              {isPublished ? "前台可见" : "前台暂不可见"}
            </Text>
            {page.data?.updated_at && (
              <Text type="supporting" color="secondary">
                最后更新于 {formatDate(page.data.updated_at)}
              </Text>
            )}
          </EditorSection>
        </VStack>
      </section>
      <ConfirmDialog
        open={confirmStatus !== null}
        onClose={() => setConfirmStatus(null)}
        onConfirm={async () => {
          if (!confirmStatus) return;
          await save.mutateAsync(saveInput(confirmStatus));
          setConfirmStatus(null);
        }}
        loading={save.isPending}
        danger={false}
        title={confirmStatus === "draft" ? "转为草稿？" : "发布关于页面？"}
        description={
          confirmStatus === "draft"
            ? "保存为草稿后，关于页面将从前台下线。"
            : "发布后，访客将看到这次提交的内容。"
        }
        confirmLabel={confirmStatus === "draft" ? "确认转为草稿" : "确认发布"}
      />
    </VStack>
  );
}
