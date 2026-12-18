import { File, Image as ImageIcon, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Button } from "../ui/Button";
import type { AttachmentLibraryItem } from "./types";

export interface AttachmentPickerProps {
  open: boolean;
  title?: string;
  description?: string;
  items: readonly AttachmentLibraryItem[];
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSelect: (attachment: AttachmentLibraryItem) => void;
  onSearch?: (query: string) => void;
  onRefresh?: () => void;
}

const formatBytes = (size?: number) => {
  if (size === undefined) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const isImageAttachment = (item: AttachmentLibraryItem) =>
  item.mimeType?.startsWith("image/") === true ||
  /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#].*)?$/i.test(item.url);

export function AttachmentPicker({
  open,
  title = "从附件库插入",
  description = "选择图片会插入图片语法，其他文件会插入普通链接。",
  items,
  loading = false,
  error,
  onClose,
  onSelect,
  onSearch,
  onRefresh,
}: AttachmentPickerProps) {
  const [query, setQuery] = useState("");

  const visibleItems = useMemo(() => {
    if (onSearch || !query.trim()) return items;
    const normalized = query.trim().toLocaleLowerCase();
    return items.filter((item) =>
      item.name.toLocaleLowerCase().includes(normalized),
    );
  }, [items, onSearch, query]);

  return (
    <Dialog
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={840}
      maxHeight="82dvh"
      purpose="info"
      padding={5}
    >
      <VStack gap={4} className="attachment-picker">
        <DialogHeader
          title={title}
          subtitle={description}
          onOpenChange={(isOpen) => {
            if (!isOpen) onClose();
          }}
          hasDivider
        />
        <HStack gap={2} align="center" wrap="wrap">
          <TextInput
            type="search"
            label="搜索附件名称"
            isLabelHidden
            value={query}
            placeholder="搜索附件名称"
            startIcon="search"
            hasClear
            onChange={(value) => {
              setQuery(value);
              onSearch?.(value);
            }}
            width={320}
          />
          {onRefresh ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw aria-hidden="true" />}
              loading={loading}
              onClick={onRefresh}
            >
              刷新
            </Button>
          ) : null}
        </HStack>
        <VStack gap={3} className="attachment-picker__body">
          {loading ? (
            <VStack gap={2} hAlign="center" padding={6}>
              <Spinner size="lg" label="正在加载附件…" />
            </VStack>
          ) : error ? (
            <VStack gap={3} align="center">
              <EmptyState
                title="附件加载失败"
                description={error}
                isCompact
                actions={
                  onRefresh ? (
                    <Button variant="outline" size="sm" onClick={onRefresh}>
                      重试
                    </Button>
                  ) : undefined
                }
              />
            </VStack>
          ) : visibleItems.length === 0 ? (
            <EmptyState
              title="没有符合条件的附件"
              description="换一个关键词，或先上传新的附件。"
              isCompact
            />
          ) : (
            <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
              {visibleItems.map((item) => {
                const image = isImageAttachment(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="attachment-picker__item"
                    onClick={() => onSelect(item)}
                  >
                    <Card variant="muted" padding={0} className="attachment-picker__thumb">
                      {image ? (
                        <img
                          src={item.thumbnailUrl ?? item.url}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <File size={28} aria-hidden="true" />
                      )}
                    </Card>
                    <VStack gap={0} align="start" className="attachment-picker__item-meta">
                      <Text weight="medium" maxLines={1}>
                        {image ? (
                          <ImageIcon size={14} aria-hidden="true" />
                        ) : (
                          <File size={14} aria-hidden="true" />
                        )}{" "}
                        {item.name}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {formatBytes(item.size) || item.mimeType || "文件"}
                      </Text>
                    </VStack>
                  </button>
                );
              })}
            </Grid>
          )}
        </VStack>
      </VStack>
    </Dialog>
  );
}
