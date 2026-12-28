import { useEffect, useRef, useState } from "react";
import { createRandomId } from "../../../shared/utils/randomId";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image, Monitor, Save, Smartphone } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { FileInput } from "@astryxdesign/core/FileInput";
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
import { apiClient } from "../../../shared/api/admin/client";
import { apiPaths } from "../../../shared/api/admin/paths";
import { AttachmentImage } from "../../../shared/editor/AttachmentImage";
import { AttachmentPicker } from "../../../shared/editor/AttachmentPicker";
import {
  createAttachmentUploader,
  createUniqueUploadFile,
} from "../../../shared/editor/upload";
import { useAuth } from "../../auth/AuthContext";
import { Button, LinkButton } from "../../../shared/ui/Button";
import { EditorHeader } from "../../../shared/content/EditorHeader";
import { ErrorState, LoadingState } from "../../../shared/ui/States";
import { useToast } from "../../../shared/ui/Toast";
import { queryKeys } from "../../../shared/api/admin/query";
import { messageFromError } from "../../../shared/utils/normalize";
import { publicHomeUrl } from "../../../shared/utils/publicSite";
import { homepageTextFields, validateHomepageText } from "./appearanceText";
import {
  homepageImage,
  normalizeHomepageText,
  type SiteAppearance,
} from "../appearance";
import { readAppearance, useAppearance } from "./useAppearance";

type BackgroundField = "desktop_background_url" | "mobile_background_url";
const uploadAttachment = createAttachmentUploader();

export function AppearancePage() {
  const { isAdmin } = useAuth();
  const page = useAppearance();
  if (page.isPending || (page.isFetching && !page.isFetchedAfterMount))
    return <LoadingState />;
  if (page.isError && !page.data)
    return (
      <ErrorState
        title="外观设置加载失败"
        description={messageFromError(page.error)}
        onRetry={() => void page.refetch()}
      />
    );
  return <AppearanceForm initial={page.data} canEdit={isAdmin} />;
}

function AppearanceForm({
  initial,
  canEdit,
}: {
  initial: SiteAppearance;
  canEdit: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [picker, setPicker] = useState<BackgroundField | null>(null);
  const [uploading, setUploading] = useState<BackgroundField | null>(null);
  const controller = useRef<AbortController | null>(null);
  const [relationKey] = useState(createRandomId);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  useEffect(() => () => controller.current?.abort(), []);
  const save = useMutation({
    mutationFn: async (next: SiteAppearance) => {
      const data = await apiClient.put<unknown>(apiPaths.appearance, {
        ...next,
        attachment_relation_key: relationKey,
      });
      return readAppearance(data);
    },
    onSuccess: (data) => {
      setSaved(data);
      setValue(data);
      queryClient.setQueryData(queryKeys.appearance, data);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attachments.all,
      });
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
  const previewURL = homepageImage(value, device === "mobile");
  const updateURL = (field: BackgroundField, url: string) => {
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
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attachments.all,
      });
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
      hint: "建议使用 5∶1 横图。留空时不显示桌面端图片。",
      icon: Monitor,
    },
    {
      field: "mobile_background_url" as const,
      title: "手机端图片",
      hint: "建议使用 3∶1 横图。留空时沿用桌面端图片。",
      icon: Smartphone,
    },
  ];

  return (
    <>
      <EditorHeader title="外观设置">
        {canEdit ? (
          <Button
            leftIcon={<Save aria-hidden="true" />}
            disabled={!dirty || hasTextError || busy}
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
        ) : (
          <Text type="supporting" role="status">
            只有管理员可以修改外观设置。
          </Text>
        )}
      </EditorHeader>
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
                  placeholder="输入图片网址"
                  isDisabled={!canEdit || busy}
                  description={hint}
                  hasClear
                  width="100%"
                />
                {canEdit && (
                  <HStack gap={2} align="center" wrap="wrap">
                    <FileInput
                      label={`上传${title}`}
                      placeholder="上传图片"
                      isLabelHidden
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      isDisabled={busy}
                      isLoading={uploading === field}
                      value={null}
                      onChange={(files) => {
                        const file = Array.isArray(files) ? files[0] : files;
                        if (file) void upload(field, file);
                      }}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Image aria-hidden="true" />}
                      disabled={busy}
                      onClick={() => setPicker(field)}
                    >
                      从附件库选择
                    </Button>
                  </HStack>
                )}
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
              <Text className="journal-title">
                {previewText.homepage_title}
              </Text>
              {previewText.homepage_subtitle && (
                <Text
                  type="supporting"
                  color="secondary"
                  className="journal-subtitle"
                >
                  {previewText.homepage_subtitle}
                </Text>
              )}
              {previewURL && (
                <VStack
                  as="figure"
                  className="journal-image"
                  data-mobile={device === "mobile"}
                  data-overlay={value.overlay_enabled}
                >
                  <AttachmentImage
                    src={previewURL}
                    alt="首页图片预览"
                    fallback={
                      <Banner
                        status="error"
                        title="图片暂时无法加载，请检查地址。前台不会展示无法加载的图片。"
                        container="card"
                      />
                    }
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
            <Text type="supporting" color="secondary">
              {dirty
                ? "预览尚未保存，点击「保存设置」后生效。"
                : "当前显示已保存的设置。"}
            </Text>
            <LinkButton
              href={publicHomeUrl()}
              target="_blank"
              variant="ghost"
              size="sm"
            >
              打开前台首页 ↗
            </LinkButton>
          </VStack>
        </Card>
      </Grid>
      {picker && (
        <AttachmentPicker
          title="选择首页图片"
          description="保存后，图片会显示在首页标题下方。"
          imagesOnly
          onClose={() => setPicker(null)}
          onSelect={(item) => {
            updateURL(picker, item.url);
            setPicker(null);
          }}
        />
      )}
    </>
  );
}
