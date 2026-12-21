import type { ReactNode } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";

export type ModalSize = "sm" | "md" | "lg" | "xl";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
}

const widths: Record<ModalSize, number> = {
  sm: 400,
  md: 540,
  lg: 740,
  xl: 980,
};

/** 使用 Astryx Dialog 提供焦点管理、Esc 关闭和统一的外观。 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
}: ModalProps) {
  if (!open) return null;
  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      width={widths[size]}
      maxHeight="88dvh"
      purpose={closeOnBackdrop ? "info" : "required"}
      padding={3}
    >
      <VStack gap={4}>
        <DialogHeader
          title={title}
          subtitle={description}
          onOpenChange={(isOpen) => {
            if (!isOpen) onClose();
          }}
          hasDivider
        />
        <VStack gap={3} className="ui-modal__body">
          {children}
        </VStack>
        {footer && (
          <HStack
            gap={2}
            wrap="wrap"
            justify="end"
            align="center"
            className="ui-modal__footer"
          >
            {footer}
          </HStack>
        )}
      </VStack>
    </Dialog>
  );
}
