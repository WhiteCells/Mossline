import { apiClient, isApiError } from "../../../shared/api/admin/client.ts";
import { apiPaths } from "../../../shared/api/admin/paths.ts";
import type { AboutPage } from "../../../shared/types/content";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseAbout(value: unknown): AboutPage {
  if (
    !isRecord(value) ||
    typeof value.content !== "string" ||
    (value.status !== "draft" && value.status !== "published")
  ) {
    throw new Error("关于页面接口返回了无效的数据");
  }
  return {
    content: value.content,
    status: value.status,
    id:
      typeof value.id === "number" || typeof value.id === "string"
        ? value.id
        : undefined,
    updated_at:
      typeof value.updated_at === "string" ? value.updated_at : undefined,
  };
}

/** 只有服务端确认资源不存在时，才允许从空白草稿开始。 */
export async function getAbout(
  signal?: AbortSignal,
): Promise<AboutPage | null> {
  try {
    return parseAbout(await apiClient.get<unknown>(apiPaths.about, { signal }));
  } catch (error) {
    if (
      isApiError(error) &&
      error.status === 404 &&
      isRecord(error.details) &&
      error.details.error_code === "NOT_FOUND"
    ) {
      return null;
    }
    throw error;
  }
}

export interface AboutInput {
  content: string;
  status: AboutPage["status"];
  attachment_relation_key: string;
}

export async function saveAbout(input: AboutInput): Promise<AboutPage> {
  return parseAbout(
    await apiClient.put<unknown, AboutInput>(apiPaths.about, input),
  );
}
