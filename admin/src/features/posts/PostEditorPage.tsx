import { useEffect, useState, type FormEvent } from "react";
import { createRandomId } from "../../shared/utils/randomId";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Eye,
  Image as ImageIcon,
  Save,
  Send,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, LinkButton } from "../../shared/ui/Button";
import { ConfirmDialog } from "../../shared/ui/ConfirmDialog";
import {
  AttachmentPicker,
  MarkdownEditor,
  type AttachmentLibraryItem,
  type UploadedAttachment,
} from "../../shared/editor";
import { PageHeader } from "../../shared/ui/PageHeader";
import { ErrorState, LoadingState } from "../../shared/ui/States";
import { useToast } from "../../shared/ui/Toast";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import type { ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { apiClient } from "../../shared/api/api";
import {
  apiDateTimeToLocalInput,
  localInputToApiDateTime,
} from "../../shared/utils/dateTime";
import {
  getFieldErrors,
  messageFromError,
  normalizePage,
} from "../../shared/utils/normalize";
import { slugify } from "../../shared/utils/format";
import { publicArticleUrl } from "../../shared/utils/publicSite";
import type {
  Attachment,
  Category,
  Post,
  PublishStatus,
  Tag,
} from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";

interface PostForm {
  title: string;
  slug: string;
  desc: string;
  cover: string;
  category_id: string;
  tag_ids: string[];
  content: string;
  status: PublishStatus;
  is_top: boolean;
  published_at: string;
  seo_title: string;
  seo_description: string;
}
const initial: PostForm = {
  title: "",
  slug: "",
  desc: "",
  cover: "",
  category_id: "",
  tag_ids: [],
  content: "",
  status: "draft",
  is_top: false,
  published_at: "",
  seo_title: "",
  seo_description: "",
};

/** 将文章响应转换为表单值，发布时间转换为浏览器本地时区 */
function postToForm(post: Post): PostForm {
  return {
    title: post.title,
    slug: post.slug,
    desc: post.desc ?? "",
    cover: post.cover ?? "",
    category_id:
      post.category && typeof post.category === "object"
        ? String(post.category.id)
        : "",
    tag_ids: (post.tags ?? []).flatMap((tag) =>
      tag && typeof tag === "object" ? [String(tag.id)] : [],
    ),
    content: post.content ?? "",
    status: post.status,
    is_top: post.is_top,
    published_at: apiDateTimeToLocalInput(post.published_at),
    seo_title: post.seo_title ?? "",
    seo_description: post.seo_description ?? "",
  };
}

export function PostEditorPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState<PostForm>(initial);
  const [savedContent, setSavedContent] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [coverPreviewFailed, setCoverPreviewFailed] = useState(false);
  const [relationKey] = useState(createRandomId);

  const post = useQuery({
    queryKey: ["post", id],
    enabled: editing,
    queryFn: ({ signal }) =>
      apiClient.get<Post>(`${apiPaths.posts}/${id}`, { signal }),
  });
  const categories = useQuery({
    queryKey: ["categories", "options"],
    queryFn: async ({ signal }) =>
      normalizePage<Category>(
        await apiClient.get<unknown>(apiPaths.categories, {
          query: { page: 1, size: 200, status: "active" },
          signal,
        }),
        ["items", "categories", "category"],
        { page: 1, size: 200 },
      ).items,
  });
  const tags = useQuery({
    queryKey: ["tags", "options"],
    queryFn: async ({ signal }) =>
      normalizePage<Tag>(
        await apiClient.get<unknown>(apiPaths.tags, {
          query: { page: 1, size: 500, status: "active" },
          signal,
        }),
        ["items", "tags", "tag"],
        { page: 1, size: 500 },
      ).items,
  });
  const attachments = useQuery({
    queryKey: ["attachments", "editor"],
    queryFn: async ({ signal }) =>
      normalizePage<Attachment>(
        await apiClient.get<unknown>(apiPaths.attachments, {
          query: { page: 1, size: 100, type: "image" },
          signal,
        }),
        ["items", "attachments", "files"],
        { page: 1, size: 100 },
      ).items,
  });

  useEffect(() => {
    if (!post.data) return;
    const next = postToForm(post.data);
    setForm(next);
    setSavedContent(next.content);
    setCoverPreviewFailed(false);
  }, [post.data]);

  const save = useMutation({
    mutationFn: (status?: PublishStatus) => {
      const payload = {
        ...form,
        status: status ?? form.status,
        published_at: localInputToApiDateTime(form.published_at),
        content_type: "markdown",
        attachment_relation_key: relationKey,
      };
      return editing
        ? apiClient.put<Post, typeof payload>(
            `${apiPaths.posts}/${id}`,
            payload,
          )
        : apiClient.post<Post, typeof payload>(apiPaths.posts, payload);
    },
    onSuccess: async (data) => {
      const next = postToForm(data);
      setForm(next);
      setSavedContent(next.content);
      setErrors({});
      queryClient.setQueryData<Post>(["post", String(data.id)], data);
      await queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast({
        tone: "success",
        title: data.status === "published" ? "文章已发布" : "文章已保存",
      });
      if (!editing) navigate(`/posts/${data.id}/edit`, { replace: true });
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

  // 按目标状态校验表单，定时发布要求选择时间，服务端仍会校验是否为未来时间
  function validate(targetStatus: PublishStatus = form.status) {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = "请输入文章标题";
    if (!form.slug.trim()) next.slug = "请输入 Slug";
    else if (!/^[a-z0-9\u4e00-\u9fa5-]+$/.test(form.slug))
      next.slug = "Slug 只能包含字母、数字、中文和连字符";
    if (!form.content.trim()) next.content = "请输入正文";
    if (targetStatus === "scheduled" && !form.published_at)
      next.published_at = "定时发布需要选择时间";
    setErrors(next);
    return !Object.keys(next).length;
  }
  // 普通保存直接提交，已发布文章的修改先进入发布确认
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!validate(form.status)) return;
    if (form.status === "published") {
      setPublishConfirm(true);
      return;
    }
    save.mutate(undefined);
  }
  // 使用立即发布的目标状态校验，通过后进入确认流程
  function publish() {
    if (validate("published")) setPublishConfirm(true);
  }
  const library: AttachmentLibraryItem[] = (attachments.data ?? []).map(
    (item) => ({
      id: String(item.id),
      name: item.name,
      url: item.url,
      mimeType: item.mime_type,
      size: item.size,
      relationCount: item.references?.length,
    }),
  );

  const updateCover = (cover: string) => {
    setCoverPreviewFailed(false);
    setForm((current) => ({ ...current, cover }));
  };

  const toggleTag = (tagId: string) => {
    setForm((current) => ({
      ...current,
      tag_ids: current.tag_ids.includes(tagId)
        ? current.tag_ids.filter((item) => item !== tagId)
        : [...current.tag_ids, tagId],
    }));
  };

  if (post.isLoading) return <LoadingState label="正在加载文章…" />;
  if (post.isError)
    return (
      <ErrorState
        title="无法打开文章"
        description={messageFromError(post.error)}
        onRetry={() => void post.refetch()}
      />
    );
  return (
    <form onSubmit={submit} className="editor-page post-editor-page">
      <PageHeader
        title={editing ? "编辑文章" : "新建文章"}
        breadcrumbs={[
          { label: "文章管理", href: "/posts" },
          { label: editing ? "编辑" : "新建" },
        ]}
        actions={
          <>
            <LinkButton
              to="/posts"
              variant="ghost"
              leftIcon={<ArrowLeft aria-hidden="true" />}
            >
              返回列表
            </LinkButton>
            {editing && form.status === "published" ? (
              <LinkButton
                href={publicArticleUrl(form.slug)}
                target="_blank"
                variant="outline"
                leftIcon={<Eye aria-hidden="true" />}
              >
                前台查看
              </LinkButton>
            ) : editing ? (
              <Button
                variant="outline"
                disabled
                leftIcon={<Eye aria-hidden="true" />}
                title="仅已发布文章可在前台查看"
              >
                前台不可见
              </Button>
            ) : null}
            <Button
              variant="outline"
              type="submit"
              loading={save.isPending}
              leftIcon={<Save aria-hidden="true" />}
            >
              保存
            </Button>
            <Button
              loading={save.isPending}
              leftIcon={<Send aria-hidden="true" />}
              onClick={publish}
            >
              发布
            </Button>
          </>
        }
      />

      <section className="editor-layout post-editor-layout">
        <VStack as="section" className="post-editor-details editor-section">
          <VStack gap={3}>
            <Heading level={2}>文章信息</Heading>
            <TextInput
              label="标题"
              placeholder="输入文章标题"
              value={form.title}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  title: value,
                  slug: current.slug || slugify(value),
                }))
              }
              isRequired
              description={`${form.title.length}/120`}
              status={
                errors.title
                  ? { type: "error", message: errors.title }
                  : undefined
              }
              width="100%"
            />
            <TextArea
              label="摘要"
              placeholder="概括文章内容，用于列表与搜索结果。"
              value={form.desc}
              onChange={(value) =>
                setForm((current) => ({ ...current, desc: value }))
              }
              rows={4}
              maxLength={300}
              width="100%"
            />
          </VStack>
        </VStack>
        <VStack gap={4} className="editor-main">
          <MarkdownEditor
            value={form.content}
            savedValue={savedContent}
            onChange={(content) => setForm((value) => ({ ...value, content }))}
            required
            error={errors.content}
            minHeight={480}
            owner={{ type: "article", id, relationKey }}
            attachmentLibrary={{
              items: library,
              loading: attachments.isLoading,
              error: attachments.isError
                ? messageFromError(attachments.error)
                : null,
              onRefresh: () => void attachments.refetch(),
            }}
            onAttachmentUploaded={(item: UploadedAttachment) => {
              void queryClient.invalidateQueries({ queryKey: ["attachments"] });
              toast({
                tone: "success",
                title: "图片已上传",
                description: item.name,
              });
            }}
            onUploadError={(error) =>
              toast({
                tone: "error",
                title: "图片上传失败",
                description: error.message,
              })
            }
          />

          <VStack as="section" gap={3} className="editor-section">
            <Heading level={2}>封面与 SEO</Heading>
            <Grid columns={{ minWidth: 240 }} gap={4}>
              <TextInput
                label="SEO 标题"
                placeholder="留空时使用文章标题"
                value={form.seo_title}
                onChange={(value) =>
                  setForm((current) => ({ ...current, seo_title: value }))
                }
                width="100%"
              />
              <TextInput
                label="封面地址"
                type="url"
                placeholder="https://… 或 /uploads/…"
                value={form.cover}
                onChange={updateCover}
                description="用于文章列表卡片与详情页顶部。"
                width="100%"
              />
            </Grid>
            <HStack gap={2} align="center" wrap="wrap">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ImageIcon aria-hidden="true" />}
                onClick={() => setCoverPickerOpen(true)}
              >
                从附件库选择封面
              </Button>
              {form.cover && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateCover("")}
                >
                  移除封面
                </Button>
              )}
            </HStack>
            {form.cover && !coverPreviewFailed && (
              <Card padding={0} className="editor-cover-preview">
                <img
                  src={form.cover}
                  alt="文章封面预览"
                  onError={() => setCoverPreviewFailed(true)}
                />
              </Card>
            )}
            {form.cover && coverPreviewFailed && (
              <Text type="supporting" color="secondary">
                封面图片暂时无法加载，请检查地址。
              </Text>
            )}
            <TextArea
              label="SEO 描述"
              placeholder="搜索结果中展示的摘要，留空时使用文章摘要。"
              value={form.seo_description}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  seo_description: value,
                }))
              }
              rows={3}
              width="100%"
            />
          </VStack>
        </VStack>

        <VStack gap={4} className="post-editor-settings">
          <VStack as="section" gap={3} className="editor-section">
            <Heading level={2}>发布设置</Heading>
            <Selector
              label="状态"
              value={form.status}
              options={[
                { value: "draft", label: "草稿" },
                { value: "published", label: "已发布" },
                { value: "scheduled", label: "定时发布" },
                { value: "offline", label: "已下架" },
              ]}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  status: (value ?? "draft") as PublishStatus,
                }))
              }
              width="100%"
            />
            <DateTimeInput
              label="发布时间"
              value={
                (form.published_at || undefined) as
                  | ISODateTimeString
                  | undefined
              }
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  published_at: value ?? "",
                }))
              }
              hasClear
              status={
                errors.published_at
                  ? { type: "error", message: errors.published_at }
                  : undefined
              }
              width="100%"
            />
            <CheckboxInput
              label="在文章列表置顶"
              description="置顶后优先展示在文章列表前方。"
              value={form.is_top}
              onChange={(checked) =>
                setForm((current) => ({ ...current, is_top: checked }))
              }
            />
          </VStack>

          <VStack as="section" gap={3} className="editor-section">
            <Heading level={2}>分类与标签</Heading>
            <Selector
              label="分类"
              value={form.category_id || "__none__"}
              options={[
                { value: "__none__", label: "未分类" },
                ...(categories.data ?? []).map((item) => ({
                  value: String(item.id),
                  label: item.name,
                })),
              ]}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  category_id: !value || value === "__none__" ? "" : value,
                }))
              }
              width="100%"
            />
            <VStack gap={2}>
              <HStack gap={2} justify="between" align="center">
                <Text type="label">标签</Text>
                <Text type="supporting" color="secondary">
                  {form.tag_ids.length
                    ? `已选 ${form.tag_ids.length} 个`
                    : "可多选"}
                </Text>
              </HStack>
              {tags.isPending ? (
                <Text type="supporting" color="secondary">
                  正在加载标签…
                </Text>
              ) : tags.data?.length ? (
                <HStack gap={1.5} wrap="wrap" className="tag-options">
                  {tags.data.map((tag) => {
                    const selected = form.tag_ids.includes(String(tag.id));
                    return (
                      <Button
                        key={tag.id}
                        variant={selected ? "primary" : "outline"}
                        size="sm"
                        aria-pressed={selected}
                        leftIcon={
                          selected ? (
                            <Check size={14} aria-hidden="true" />
                          ) : undefined
                        }
                        onClick={() => toggleTag(String(tag.id))}
                      >
                        {tag.name}
                      </Button>
                    );
                  })}
                </HStack>
              ) : (
                <Text type="supporting" color="secondary">
                  暂无可用标签
                </Text>
              )}
            </VStack>
          </VStack>

          <VStack as="section" gap={3} className="editor-section">
            <Heading level={2}>固定链接</Heading>
            <TextInput
              label="Slug"
              placeholder="your-slug"
              value={form.slug}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  slug: slugify(value),
                }))
              }
              isRequired
              status={
                errors.slug
                  ? { type: "error", message: errors.slug }
                  : undefined
              }
              description={`/articles/${form.slug || "your-slug"}`}
              width="100%"
            />
          </VStack>
        </VStack>
      </section>

      <AttachmentPicker
        open={coverPickerOpen}
        title="选择文章封面"
        description="从附件库选择一张图片作为文章封面。"
        items={library.filter((item) => item.mimeType?.startsWith("image/"))}
        loading={attachments.isLoading}
        error={attachments.isError ? messageFromError(attachments.error) : null}
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(item) => {
          updateCover(item.url);
          setCoverPickerOpen(false);
        }}
        onRefresh={() => void attachments.refetch()}
      />

      <ConfirmDialog
        open={publishConfirm}
        onClose={() => !save.isPending && setPublishConfirm(false)}
        onConfirm={async () => {
          await save.mutateAsync("published");
          setPublishConfirm(false);
        }}
        loading={save.isPending}
        danger={false}
        title="发布这篇文章？"
        description="发布后文章会按设定时间出现在前台，请确认标题、正文和可见信息已经检查。"
        confirmLabel="确认发布"
      />
    </form>
  );
}
