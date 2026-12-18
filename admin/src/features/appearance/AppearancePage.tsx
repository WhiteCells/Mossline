import { useEffect, useRef, useState } from "react";
import { createRandomId } from "../../shared/utils/randomId";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image, Monitor, Save, Smartphone, Upload } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { apiClient } from "../../shared/api/api";
import { apiPaths } from "../../shared/api/paths";
import {
  AttachmentPicker,
  createAttachmentUploader,
  createUniqueUploadFile,
} from "../../shared/editor";
import { useAuth } from "../auth/AuthContext";
import { Button, LinkButton } from "../../shared/ui/Button";
import { PageHeader } from "../../shared/ui/PageHeader";
import { ErrorState, LoadingState } from "../../shared/ui/States";
import { useToast } from "../../shared/ui/Toast";
import type { Attachment } from "../../shared/types/content";
import { messageFromError, normalizePage } from "../../shared/utils/normalize";
import {
  homepageTextFields,
  normalizeHomepageText,
  validateHomepageText,
  type HomepageText,
} from "./appearanceText";

interface Appearance extends HomepageText {
  desktop_background_url: string;
  mobile_background_url: string;
  overlay_enabled: boolean;
}
type AppearanceResponse = Omit<Appearance, keyof HomepageText> &
  Partial<HomepageText>;
type BackgroundField = "desktop_background_url" | "mobile_background_url";
const queryKey = ["site-appearance"];
const uploadAttachment = createAttachmentUploader();

export function AppearancePage() {
  const { user } = useAuth();
  const page = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const data = await apiClient.get<AppearanceResponse>(
        apiPaths.appearance,
        {
          signal,
        },
      );
      return { ...data, ...normalizeHomepageText(data) };
    },
    refetchOnWindowFocus: false,
  });
  if (page.isPending) return <LoadingState label="正在加载外观设置…" />;
  if (page.isError)
    return (
      <ErrorState
        title="外观设置加载失败"
        description={messageFromError(page.error)}
        onRetry={() => void page.refetch()}
      />
    );
  return (
    <AppearanceForm
      initial={page.data}
      canEdit={
        user?.role === "admin" || user?.roles?.includes("admin") === true
      }
    />
  );
}

function AppearanceForm({
  initial,
  canEdit,
}: {
  initial: Appearance;
  canEdit: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [picker, setPicker] = useState<BackgroundField | null>(null);
  const [librarySearch, setLibrarySearch] = useState("");
  const [uploading, setUploading] = useState<BackgroundField | null>(null);
  const [failedURL, setFailedURL] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const [relationKey] = useState(createRandomId);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  useEffect(() => () => controller.current?.abort(), []);
  const attachments = useQuery({
    queryKey: ["attachments", "appearance", librarySearch],
    enabled: picker !== null,
    queryFn: async ({ signal }) =>
      normalizePage<Attachment>(
        await apiClient.get<unknown>(apiPaths.attachments, {
          query: { page: 1, size: 200, type: "image", search: librarySearch },
          signal,
        }),
        ["items", "attachments", "files"],
        { page: 1, size: 200 },
      ).items,
  });
  const save = useMutation({
    mutationFn: async (next: Appearance) => {
      const data = await apiClient.put<AppearanceResponse>(
        apiPaths.appearance,
        {
          ...next,
          attachment_relation_key: relationKey,
        },
      );
      return { ...data, ...normalizeHomepageText(data) };
    },
    onSuccess: (data) => {
      setSaved(data);
      setValue(data);
      queryClient.setQueryData(queryKey, data);
      void queryClient.invalidateQueries({ queryKey: ["attachments"] });
      toast({
        tone: "success",
        title: "外观设置已保存",
        description: "首页文案和图片设置已更新。",
      });
    },
    onError: (error) =>
      toast({
        tone: "error",
        title: "保存失败",
        description: messageFromError(error),
      }),
  });
  const busy = uploading !== null || save.isPending;
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  const textFields = homepageTextFields.map((field) => ({
    ...field,
    error: validateHomepageText(value[field.field], field.limit),
  }));
  const hasTextError = textFields.some(({ error }) => Boolean(error));
  const previewText = normalizeHomepageText(value);
  const previewURL =
    device === "mobile"
      ? value.mobile_background_url || value.desktop_background_url
      : value.desktop_background_url;
  const customPreview = Boolean(previewURL && failedURL !== previewURL);
  const updateURL = (field: BackgroundField, url: string) => {
    setFailedURL(null);
    setValue((current) => ({ ...current, [field]: url }));
  };
  async function upload(field: BackgroundField, file: File) {
    const uploadController = new AbortController();
    controller.current = uploadController;
    setUploading(field);
    try {
      const item = await uploadAttachment({
        file: createUniqueUploadFile(file),
        owner: { type: "site", relationKey },
        signal: uploadController.signal,
        onProgress: () => {},
      });
      updateURL(field, item.url);
      void attachments.refetch();
    } catch (error) {
      if (!uploadController.signal.aborted)
        toast({
          tone: "error",
          title: "图片上传失败",
          description: messageFromError(error),
        });
    } finally {
      if (!uploadController.signal.aborted) setUploading(null);
    }
  }

  const fields = [
    {
      field: "desktop_background_url" as const,
      title: "桌面端图片",
      hint: "建议使用横向图片。留空时只显示首页标题。",
      icon: Monitor,
    },
    {
      field: "mobile_background_url" as const,
      title: "手机端图片",
      hint: "建议使用竖向图片。留空时沿用桌面端图片。",
      icon: Smartphone,
    },
  ];

  return (
    <>
      <PageHeader
        title="外观设置"
        description="设置首页的标题、简介和图片。"
        actions={
          <Button
            leftIcon={<Save aria-hidden="true" />}
            disabled={!canEdit || !dirty || hasTextError || busy}
            loading={save.isPending}
            onClick={() =>
              save.mutate({
                ...value,
                homepage_title: value.homepage_title.trim(),
                homepage_subtitle: value.homepage_subtitle.trim(),
                desktop_background_url: value.desktop_background_url.trim(),
                mobile_background_url: value.mobile_background_url.trim(),
              })
            }
          >
            保存设置
          </Button>
        }
      />
      {!canEdit && (
        <Text type="supporting" role="status">
          只有管理员可以修改外观设置。
        </Text>
      )}
      <Grid
        columns={{ minWidth: 360, max: 2 }}
        gap={5}
        className="appearance-layout"
      >
        <VStack gap={4}>
          <Card padding={5}>
            <VStack gap={4}>
              <Heading level={2}>首页文案</Heading>
              {textFields.map(
                ({ field, label, placeholder, description, limit, error }) => (
                  <TextInput
                    key={field}
                    label={label}
                    value={value[field]}
                    onChange={(next) =>
                      setValue((current) => ({ ...current, [field]: next }))
                    }
                    placeholder={placeholder}
                    description={`${description}最多 ${limit} 个字符。`}
                    status={
                      error ? { type: "error", message: error } : undefined
                    }
                    isDisabled={!canEdit || busy}
                    hasClear
                    width="100%"
                  />
                ),
              )}
            </VStack>
          </Card>
          {fields.map(({ field, title, hint, icon: DeviceIcon }) => (
            <Card padding={5} key={field}>
              <VStack gap={4}>
                <HStack gap={2} align="center">
                  <DeviceIcon aria-hidden="true" />
                  <Heading level={2}>{title}</Heading>
                </HStack>
                <TextInput
                  label="图片地址"
                  value={value[field]}
                  onChange={(next) => updateURL(field, next)}
                  placeholder="输入图片网址，或从下方上传 / 选择"
                  isDisabled={!canEdit || busy}
                  description={hint}
                  hasClear
                  width="100%"
                />
                <HStack gap={2} align="center" wrap="wrap">
                  <input
                    id={`upload-${field}`}
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    disabled={!canEdit || busy}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void upload(field, file);
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Upload aria-hidden="true" />}
                    loading={uploading === field}
                    disabled={!canEdit || busy}
                    onClick={() =>
                      document.getElementById(`upload-${field}`)?.click()
                    }
                  >
                    {uploading === field ? "正在上传…" : "上传图片"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Image aria-hidden="true" />}
                    disabled={!canEdit || busy}
                    onClick={() => setPicker(field)}
                  >
                    从附件库选择
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canEdit || busy || !value[field]}
                    onClick={() => updateURL(field, "")}
                  >
                    清除
                  </Button>
                </HStack>
              </VStack>
            </Card>
          ))}
          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>图片蒙版</Heading>
              <Switch
                label="淡化图片"
                description="在图片上叠加一层页面底色。关闭后显示原图。"
                value={value.overlay_enabled}
                onChange={(checked) =>
                  setValue((current) => ({
                    ...current,
                    overlay_enabled: checked,
                  }))
                }
                isDisabled={!canEdit || busy}
                width="100%"
              />
            </VStack>
          </Card>
        </VStack>

        <Card padding={5} className="appearance-preview-panel">
          <VStack gap={4}>
            <HStack justify="between" align="center" wrap="wrap" gap={3}>
              <Heading level={2}>效果预览</Heading>
              <SegmentedControl
                value={device}
                onChange={(next) => setDevice(next as "desktop" | "mobile")}
                label="预览设备"
                size="sm"
              >
                <SegmentedControlItem
                  value="desktop"
                  label="桌面端"
                  icon={<Monitor aria-hidden="true" />}
                />
                <SegmentedControlItem
                  value="mobile"
                  label="手机端"
                  icon={<Smartphone aria-hidden="true" />}
                />
              </SegmentedControl>
            </HStack>
            <VStack gap={2} className={`appearance-preview is-${device}`}>
              <Text className="appearance-preview-brand">
                {previewText.homepage_title}
              </Text>
              {previewText.homepage_subtitle && (
                <Text
                  type="supporting"
                  color="secondary"
                  className="appearance-preview-subtitle"
                >
                  {previewText.homepage_subtitle}
                </Text>
              )}
              {customPreview && (
                <VStack
                  className={`appearance-preview-media${value.overlay_enabled ? " has-overlay" : ""}`}
                >
                  <img
                    src={previewURL}
                    alt="首页图片预览"
                    onError={() => setFailedURL(previewURL)}
                  />
                </VStack>
              )}
              <Text
                type="supporting"
                weight="semibold"
                className="appearance-preview-list"
              >
                最近文章
              </Text>
            </VStack>
            {previewURL && failedURL === previewURL && (
              <Banner
                status="error"
                title="图片暂时无法加载，请检查地址。前台会隐藏无法加载的图片。"
                container="card"
              />
            )}
            <Text type="supporting" color="secondary">
              {dirty
                ? "预览尚未保存，点击「保存设置」后生效。"
                : "当前显示已保存的设置。"}
            </Text>
            <LinkButton href="/" target="_blank" variant="ghost" size="sm">
              打开前台首页 ↗
            </LinkButton>
          </VStack>
        </Card>
      </Grid>
      <AttachmentPicker
        title="选择首页图片"
        description="保存后，图片会显示在首页标题下方。"
        onSearch={setLibrarySearch}
        open={picker !== null}
        items={(attachments.data ?? [])
          .filter((item) => item.mime_type?.startsWith("image/"))
          .map((item) => ({
            id: String(item.id),
            name: item.name,
            url: item.url,
            mimeType: item.mime_type,
            size: item.size,
          }))}
        loading={attachments.isPending}
        error={attachments.isError ? messageFromError(attachments.error) : null}
        onClose={() => setPicker(null)}
        onRefresh={() => void attachments.refetch()}
        onSelect={(item) => {
          if (picker) updateURL(picker, item.url);
          setPicker(null);
        }}
      />
    </>
  );
}
