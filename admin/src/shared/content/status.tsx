import { HStack } from "@astryxdesign/core/HStack";
import { StatusDot, type StatusDotVariant } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";

const labels: Record<string, string> = {
  healthy: "正常",
  degraded: "部分异常",
  down: "不可用",
  checking: "正在探测…",
  available: "可用",
  active: "启用",
  disabled: "禁用",
  draft: "草稿",
  published: "已发布",
  scheduled: "定时发布",
  offline: "已下架",
  public: "公开",
  private: "私密",
  unlisted: "不公开列出",
};

const tones: Record<string, StatusDotVariant> = {
  healthy: "success",
  degraded: "warning",
  down: "error",
  available: "success",
  active: "success",
  published: "success",
  disabled: "neutral",
  draft: "warning",
  scheduled: "accent",
  offline: "error",
  public: "success",
  private: "warning",
  unlisted: "neutral",
};

export function StatusBadge({ status }: { status: string }) {
  const label = labels[status] ?? status;
  return (
    <HStack as="span" gap={1.5} align="center">
      <StatusDot
        variant={tones[status] ?? "neutral"}
        label={label}
        aria-hidden="true"
      />
      <Text as="span" type="supporting" color="secondary">
        {label}
      </Text>
    </HStack>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function displayName(
  value: string | { name?: string; nickname?: string } | null | undefined,
): string {
  if (!value) return "—";
  if (typeof value === "string") return value;
  return value.nickname || value.name || "—";
}
