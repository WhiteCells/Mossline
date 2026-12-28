import type { ReactNode } from "react";
import { ArrowLeft, Save, Send } from "lucide-react";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Button, LinkButton } from "../ui/Button";

export function EditorHeader({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <HStack
      as="header"
      gap={4}
      align="center"
      justify="between"
      wrap="wrap"
      className="page-header__row editor-header"
    >
      <Heading level={1} className="page-header__title">
        {title}
      </Heading>
      <HStack
        gap={2}
        align="center"
        wrap="wrap"
        className="page-header__actions"
      >
        {children}
      </HStack>
    </HStack>
  );
}

interface ContentEditorHeaderProps {
  title: string;
  backTo?: string;
  saving: boolean;
  saveLabel?: string;
  onSave?: () => void;
  onPublish: () => void;
  children?: ReactNode;
}

export function ContentEditorHeader({
  title,
  backTo,
  saving,
  saveLabel = "保存",
  onSave,
  onPublish,
  children,
}: ContentEditorHeaderProps) {
  return (
    <EditorHeader title={title}>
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
