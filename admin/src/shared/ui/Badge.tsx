import type { HTMLAttributes } from "react";
import { Badge as AstryxBadge } from "@astryxdesign/core/Badge";

export type BadgeTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent";

const toneMap = {
  neutral: "neutral",
  success: "success",
  warning: "warning",
  danger: "error",
  info: "info",
  accent: "neutral",
} as const;

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  tone?: BadgeTone;
  dot?: boolean;
  children: string | number;
}

export function Badge({ tone = "neutral", children, ...props }: BadgeProps) {
  return (
    <AstryxBadge
      label={children}
      variant={toneMap[tone]}
      className={props.className}
    />
  );
}
