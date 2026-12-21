import type { ReactNode } from "react";
import {
  DateTimeInput,
  type ISODateTimeString,
} from "@astryxdesign/core/DateTimeInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/VStack";
import { publicationOptions } from "../resources/useResourceList";
import type { PublishStatus } from "../types/content";

export function EditorSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <VStack as="section" gap={3} className="editor-section">
      <Heading level={2}>{title}</Heading>
      {children}
    </VStack>
  );
}

interface PublicationFieldsProps {
  status: PublishStatus;
  onStatusChange: (status: PublishStatus) => void;
  publishedAt: string;
  onTimeChange: (time: string) => void;
  timeError?: string;
  children?: ReactNode;
}

export function PublicationFields({
  status,
  onStatusChange,
  publishedAt,
  onTimeChange,
  timeError,
  children,
}: PublicationFieldsProps) {
  return (
    <EditorSection title="发布设置">
      <Selector
        label="状态"
        value={status}
        options={publicationOptions}
        onChange={(value) => onStatusChange(value as PublishStatus)}
        width="100%"
      />
      <DateTimeInput
        label="发布时间"
        value={(publishedAt || undefined) as ISODateTimeString | undefined}
        onChange={(value) => onTimeChange(value ?? "")}
        placeholder="选择日期"
        timePlaceholder="选择时间"
        hasClear
        status={timeError ? { type: "error", message: timeError } : undefined}
        width="100%"
      />
      {children}
    </EditorSection>
  );
}
