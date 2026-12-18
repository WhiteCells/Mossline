import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";

export function PageCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card padding={5} className={`page-card ${className}`.trim()}>
      {children}
    </Card>
  );
}
