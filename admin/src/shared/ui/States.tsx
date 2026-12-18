import type { ReactNode } from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState as AstryxEmptyState } from "@astryxdesign/core/EmptyState";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Skeleton as AstryxSkeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";

export interface LoadingStateProps {
  label?: string;
  compact?: boolean;
}

export function LoadingState({
  label = "正在加载数据…",
  compact = false,
}: LoadingStateProps) {
  return (
    <Center padding={compact ? 4 : 8}>
      <VStack role="status" aria-live="polite" gap={3} hAlign="center">
        <Spinner size={compact ? "md" : "lg"} label={label} />
      </VStack>
    </Center>
  );
}

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title = "暂无数据",
  description = "当前条件下没有可显示的内容。",
  icon = <Inbox aria-hidden="true" />,
  action,
}: EmptyStateProps) {
  return (
    <AstryxEmptyState
      title={title}
      description={description}
      icon={icon}
      actions={action}
    />
  );
}

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
}

export function ErrorState({
  title = "加载失败",
  description = "请求没有成功，请检查网络后重试。",
  onRetry,
  retryLabel = "重新加载",
  compact = false,
}: ErrorStateProps) {
  return (
    <VStack role="alert">
      <AstryxEmptyState
        title={title}
        description={description}
        icon={<AlertCircle aria-hidden="true" />}
        isCompact={compact}
        actions={
          onRetry ? (
            <Button
              variant="outline"
              leftIcon={<RefreshCw aria-hidden="true" />}
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          ) : undefined
        }
      />
    </VStack>
  );
}

export function Skeleton({
  width,
  height = 16,
}: {
  width?: number | string;
  height?: number | string;
}) {
  return <AstryxSkeleton width={width} height={height} radius={2} />;
}
