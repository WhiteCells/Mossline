import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Button } from "./Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  onClose: () => void;
  onConfirm: () => void | Promise<unknown>;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  danger?: boolean;
  impact?: ReactNode;
}

/** 展示操作确认，等待状态、错误提示和成功后的关闭均由调用方控制 */
export function ConfirmDialog({
  open,
  title,
  description,
  onClose,
  onConfirm,
  confirmLabel = "确认",
  cancelLabel = "取消",
  loading = false,
  danger = true,
  impact,
}: ConfirmDialogProps) {
  const handleConfirm = () => {
    try {
      void Promise.resolve(onConfirm()).catch(() => undefined);
    } catch {
      // 操作错误和等待状态由调用方处理，避免重复提示
    }
  };

  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onClose}
      title={title}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={handleConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <HStack gap={3} align="start">
        <Icon
          icon={AlertTriangle}
          size="lg"
          color={danger ? "error" : "accent"}
        />
        <VStack gap={3}>
          <Text type="body">{description}</Text>
          {impact && (
            <Card variant="muted" padding={3} className="ui-confirm__impact">
              {impact}
            </Card>
          )}
        </VStack>
      </HStack>
    </Modal>
  );
}
