import { Link } from "@astryxdesign/core/Link";
import type { DataTableColumn } from "../../../shared/ui/DataTable";
import type { FriendLink } from "../../../shared/types/content";
import { apiPaths } from "../../../shared/api/admin/paths";
import {
  ResourceManager,
  type ManagedResource,
} from "../../../shared/resources/ResourceManager";

type FriendResource = FriendLink & ManagedResource;
const columns: DataTableColumn<FriendResource>[] = [
  {
    key: "uri",
    header: "网址",
    cell: (item) => (
      <Link as="a" href={item.uri} isExternalLink>
        {item.uri}
      </Link>
    ),
  },
  {
    key: "group",
    header: "分组",
    cell: (item) => item.group || "默认",
  },
];

export function FriendsPage() {
  return (
    <ResourceManager<FriendResource>
      endpoint={apiPaths.friends}
      queryKey="friends"
      singular="友链"
      listKeys={["items", "friends", "links"]}
      fields={[
        { name: "name", label: "站点名称", required: true },
        {
          name: "uri",
          label: "网址",
          type: "url",
          required: true,
          validate: (value) => {
            try {
              new URL(String(value));
              return undefined;
            } catch {
              return "请输入包含 http:// 或 https:// 的有效网址";
            }
          },
        },
        {
          name: "logo",
          label: "Logo 地址",
          type: "url",
        },
        { name: "group", label: "分组" },
        { name: "desc", label: "描述", type: "textarea", full: true },
        { name: "sort", label: "排序", type: "number" },
        { name: "activate", label: "状态", type: "checkbox" },
      ]}
      createInitial={{
        name: "",
        uri: "",
        logo: "",
        group: "",
        desc: "",
        sort: 0,
        activate: true,
      }}
      toForm={(item) => ({
        name: item.name,
        uri: item.uri,
        logo: item.logo ?? "",
        group: item.group ?? "",
        desc: item.desc ?? "",
        sort: item.sort ?? 0,
        activate: item.activate,
      })}
      extraColumns={columns}
    />
  );
}
