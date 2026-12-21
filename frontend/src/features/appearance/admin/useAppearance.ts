import { useQuery } from "@tanstack/react-query";
import { parseAppearance } from "../appearance";
import { apiClient } from "../../../shared/api/admin/client";
import { apiPaths } from "../../../shared/api/admin/paths";
import { queryKeys } from "../../../shared/api/admin/query";

export function readAppearance(data: unknown) {
  const value = parseAppearance(data);
  if (!value) throw new Error("服务器返回的外观配置无效");
  return value;
}

/** 站点标题和设置表单订阅同一条缓存，保存成功时同时生效 */
export function useAppearance() {
  return useQuery({
    queryKey: queryKeys.appearance,
    queryFn: async ({ signal }) => {
      const data = await apiClient.get<unknown>(apiPaths.appearance, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      });
      return readAppearance(data);
    },
    retry: false,
    refetchOnReconnect: false,
  });
}
