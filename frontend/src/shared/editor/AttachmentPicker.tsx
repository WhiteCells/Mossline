import { File, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Button } from "../ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../ui/States";
import { Modal } from "../ui/Modal";
import { Pagination } from "../ui/Pagination";
import { apiClient } from "../api/admin/client";
import { apiPaths } from "../api/admin/paths";
import { queryKeys } from "../api/admin/query";
import type { Attachment } from "../types/content";
import { formatBytes } from "../utils/format";
import { messageFromError, normalizePage } from "../utils/normalize";
import { AttachmentImage } from "./AttachmentImage";
import type { AttachmentLibraryItem } from "./types";

export interface AttachmentPickerProps {
  title?: string;
  description?: string;
  imagesOnly?: boolean;
  onClose: () => void;
  onSelect: (attachment: AttachmentLibraryItem) => void;
}

/** 只在选择器打开时查询，封面和首页图片共用图片筛选，正文还可以插入其他附件。 */
export function AttachmentPicker({
  title = "从附件库插入",
  description = "选择图片会插入图片语法，其他文件会插入普通链接。",
  imagesOnly = false,
  onClose,
  onSelect,
}: AttachmentPickerProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = {
    page,
    size: 12,
    search: search.trim(),
    type: imagesOnly ? "image" : undefined,
  };
  const library = useQuery({
    queryKey: queryKeys.attachments.list(query),
    queryFn: async ({ signal }) =>
      normalizePage<Attachment>(
        await apiClient.get<unknown>(apiPaths.attachments, { query, signal }),
        ["items", "attachments", "files"],
        query,
      ),
  });
  const refresh = () => void library.refetch();
  const items = library.data?.items ?? [];
  const pagination = library.data?.pagination;
  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
    >
      <VStack gap={3} className="attachment-picker">
        <HStack gap={2} align="center" wrap="wrap">
          <TextInput
            type="search"
            label="搜索附件名称"
            isLabelHidden
            value={search}
            placeholder="搜索附件名称"
            startIcon="search"
            hasClear
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            width="min(100%, 20rem)"
          />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw aria-hidden="true" />}
            loading={library.isFetching}
            onClick={refresh}
          >
            刷新
          </Button>
        </HStack>
        <VStack gap={3} className="attachment-picker__body">
          {library.isPending || library.isFetching ? (
            <LoadingState compact />
          ) : library.isError ? (
            <ErrorState
              title="附件加载失败"
              description={messageFromError(library.error)}
              onRetry={refresh}
              compact
            />
          ) : !items.length ? (
            <EmptyState
              title="没有符合条件的附件"
              description="换一个关键词，或先上传新的附件。"
              compact
            />
          ) : (
            <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
              {items.map((item) => {
                const image = item.mime_type?.startsWith("image/");
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="attachment-picker__item"
                    onClick={() =>
                      onSelect({
                        id: String(item.id),
                        name: item.name,
                        url: item.url,
                        mimeType: item.mime_type,
                        size: item.size,
                        relationCount: item.references?.length,
                      })
                    }
                  >
                    <Card
                      variant="muted"
                      padding={0}
                      className="attachment-picker__thumb"
                    >
                      {image ? (
                        <AttachmentImage src={item.url} alt="" loading="lazy" />
                      ) : (
                        <File size={28} aria-hidden="true" />
                      )}
                    </Card>
                    <VStack
                      gap={0}
                      align="start"
                      className="attachment-picker__item-meta"
                    >
                      <Text weight="medium" maxLines={1}>
                        {item.name}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {formatBytes(item.size)}
                      </Text>
                    </VStack>
                  </button>
                );
              })}
            </Grid>
          )}
        </VStack>
        {pagination && pagination.total_pages > 1 && (
          <Pagination
            page={page}
            pageSize={pagination.size}
            pageSizeOptions={[]}
            total={pagination.total}
            onPageChange={setPage}
          />
        )}
      </VStack>
    </Modal>
  );
}
