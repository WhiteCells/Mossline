import type { ReactNode } from "react";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

interface PrimaryCellProps {
  title: ReactNode;
  detail: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function PrimaryCell({
  title,
  detail,
  leading,
  trailing,
}: PrimaryCellProps) {
  return (
    <HStack align="center" gap={2} className="ui-table-primary">
      {leading}
      <VStack gap={0} className="ui-table-primary">
        <Text weight="medium" maxLines={1}>
          {title}
        </Text>
        <Text type="supporting" maxLines={1}>
          {detail}
        </Text>
      </VStack>
      {trailing}
    </HStack>
  );
}

export function TableActions({ children }: { children: ReactNode }) {
  return (
    <HStack gap={0.5} justify="end" className="ui-table-actions">
      {children}
    </HStack>
  );
}
