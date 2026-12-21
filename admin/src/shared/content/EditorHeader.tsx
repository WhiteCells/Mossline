import type { ReactNode } from "react";
import { ArrowLeft, Save, Send } from "lucide-react";
import { HStack } from "@astryxdesign/core/HStack";
import { Button, LinkButton } from "../ui/Button";

export function EditorHeader({ children }: { children: ReactNode }) {
  return (
    <HStack
      as="header"
      gap={2}
      align="center"
      justify="end"
      wrap="wrap"
      className="page-header__actions"
    >
      {children}
    </HStack>
  );
}

interface ContentEditorHeaderProps {
  backTo?: string;
  saving: boolean;
  saveLabel?: string;
  onSave?: () => void;
  onPublish: () => void;
  children?: ReactNode;
}

export function ContentEditorHeader({
  backTo,
  saving,
  saveLabel = "保存",
  onSave,
  onPublish,
  children,
}: ContentEditorHeaderProps) {
  return (
    <EditorHeader>
      {backTo && (
        <LinkButton
          to={backTo}
          variant="ghost"
          leftIcon={<ArrowLeft aria-hidden="true" />}
        >
          返回列表
        </LinkButton>
      )}
      {children}
      <Button
        variant="outline"
        type={onSave ? "button" : "submit"}
        onClick={onSave}
        loading={saving}
        leftIcon={<Save aria-hidden="true" />}
      >
        {saveLabel}
      </Button>
      <Button
        loading={saving}
        leftIcon={<Send aria-hidden="true" />}
        onClick={onPublish}
      >
        发布
      </Button>
    </EditorHeader>
  );
}
