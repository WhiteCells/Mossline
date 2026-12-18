import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Save, Send } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useAuth } from "../auth/AuthContext";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import {
  MarkdownEditor,
  MarkdownPreview,
  type AttachmentLibraryItem,
} from "../../shared/editor";
import { Modal } from "../../shared/ui/Modal";
import { PageHeader } from "../../shared/ui/PageHeader";
import { ErrorState, LoadingState } from "../../shared/ui/States";
import { useToast } from "../../shared/ui/Toast";
import { apiClient } from "../../shared/api/api";
import { apiPaths } from "../../shared/api/paths";
import { queryKeys } from "../../shared/api/query";
import { formatDate } from "../../shared/utils/format";
import { messageFromError, normalizePage } from "../../shared/utils/normalize";
import { createRandomId } from "../../shared/utils/randomId";
import type { Attachment } from "../../shared/types/content";
import { getAbout, saveAbout, type AboutInput } from "./aboutApi";

export function AboutPage() {
  const [editedContent, setEditedContent] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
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
  });
  const attachments = useQuery({
    queryKey: ["attachments", "editor"],
    enabled: canEdit && page.data !== undefined,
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
  const library: AttachmentLibraryItem[] = (attachments.data ?? []).map(
    (item) => ({
      id: String(item.id),
      name: item.name,
      url: item.url,
      mimeType: item.mime_type,
      size: item.size,
    }),
  );
  if (!canEdit)
    return (
      <>
        <PageHeader title="关于页面" />
        <ErrorState
          title="无法编辑关于页面"
          description="仅管理员和编辑可管理关于页面。"
        />
      </>
    );
  if (page.data === undefined)
    return (
      <>
        <PageHeader title="关于页面" />
        {page.isError && !page.isFetching ? (
          <ErrorState
            title="无法加载关于页面"
            description={messageFromError(page.error)}
            onRetry={() => void page.refetch()}
          />
        ) : (
          <LoadingState label="正在加载关于页面…" />
        )}
      </>
    );
  return (
    <VStack className="editor-page">
      <PageHeader
        title="关于页面"
        description="编辑访客在前台看到的站点介绍。"
        actions={
          <>
            <Button
              variant="outline"
              leftIcon={<Eye aria-hidden="true" />}
              onClick={() => setPreview(true)}
            >
              页面预览
            </Button>
            <Button
              variant="outline"
              loading={save.isPending}
              leftIcon={<Save aria-hidden="true" />}
              onClick={() => {
                if (isPublished) setConfirmStatus("draft");
                else save.mutate(saveInput("draft"));
              }}
            >
              保存草稿
            </Button>
            <Button
              loading={save.isPending}
              leftIcon={<Send aria-hidden="true" />}
              onClick={() => setConfirmStatus("published")}
            >
              发布
            </Button>
          </>
        }
      />
      <section className="editor-layout">
        <VStack gap={0} className="editor-main">
          <MarkdownEditor
            value={content}
            savedValue={saved}
            onChange={setEditedContent}
            owner={{
              type: "about",
              id: page.data?.id ? String(page.data.id) : undefined,
              relationKey,
            }}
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
        <VStack as="aside" gap={0} className="editor-aside">
          <Card padding={4}>
            <VStack gap={2}>
              <Heading level={2}>页面状态</Heading>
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
            </VStack>
          </Card>
        </VStack>
      </section>
      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title="关于页面预览"
        size="xl"
      >
        <VStack gap={0} minHeight="min(24rem, 45dvh)" padding={2}>
          <MarkdownPreview value={content} />
        </VStack>
      </Modal>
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
