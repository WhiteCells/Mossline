import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Spinner } from "@astryxdesign/core/Spinner";
import { VStack } from "@astryxdesign/core/VStack";
import type { ResourceState } from "../hooks/resource";
import { Icon } from "./Icon";

export interface AsyncStateProps {
  resource: ResourceState<unknown>;
  empty?: boolean;
  emptyTitle?: string;
  children: ReactNode;
}

export function LoadingState() {
  return (
    <Center padding={8} role="status" aria-live="polite">
      <Spinner size="lg" />
    </Center>
  );
}

export function AsyncState({
  resource,
  empty = false,
  emptyTitle = "暂无内容",
  children,
}: AsyncStateProps) {
  if (resource.status === "loading") return <LoadingState />;
  if (resource.status === "error")
    return (
      <VStack role="alert">
        <EmptyState
          title="无法加载内容"
          description={resource.error.message || "请稍后重试。"}
          icon={<Icon name="info" size={28} />}
          actions={
            <Button
              label="重新加载"
              variant="secondary"
              icon={<Icon name="arrow" size={17} />}
              onClick={resource.retry}
            />
          }
        />
      </VStack>
    );
  if (empty)
    return (
      <EmptyState title={emptyTitle} icon={<Icon name="leaf" size={28} />} />
    );
  return children;
}
