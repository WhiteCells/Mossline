import type { ReactNode } from "react";
import { HStack } from "@astryxdesign/core/HStack";

interface EditorHeaderProps {
  children: ReactNode;
}

export function EditorHeader({ children }: EditorHeaderProps) {
  return (
    <header className="page-header">
      <HStack
        gap={2}
        align="center"
        justify="end"
        wrap="wrap"
        className="page-header__actions"
      >
        {children}
      </HStack>
    </header>
  );
}
