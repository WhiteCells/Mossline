import type { DataTableColumn } from "../../shared/ui/DataTable";
import type { Category } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/admin/paths";
import {
  ResourceManager,
  type ManagedResource,
} from "../../shared/resources/ResourceManager";

type CategoryResource = Category & ManagedResource;

const columns: DataTableColumn<CategoryResource>[] = [
  {
    key: "parent",
    header: "上级分类",
    cell: (item) => (item.parent_id ? String(item.parent_id) : "顶级分类"),
  },
  {
    key: "posts",
    header: "文章数",
    width: 90,
    cell: (item) => item.post_count ?? "—",
  },
];

export function CategoriesPage() {
  return (
    <ResourceManager<CategoryResource>
      endpoint={apiPaths.categories}
      queryKey="categories"
      singular="分类"
      listKeys={["items", "categories", "category"]}
      fields={[
        { name: "name", label: "分类名称", required: true },
        {
          name: "slug",
          label: "Slug",
          required: true,
          hint: "建议仅使用小写字母、数字和连字符。",
        },
        {
          name: "parent_id",
          label: "上级分类",
          placeholder: "留空表示顶级分类",
          hint: "留空创建顶级分类；已有分类 ID 可作为上级。",
        },
        { name: "sort", label: "排序", type: "number" },
        { name: "activate", label: "状态", type: "checkbox", full: true },
      ]}
      createInitial={{
        name: "",
        slug: "",
        parent_id: "",
        sort: 0,
        activate: true,
      }}
      toForm={(item) => ({
        name: item.name,
        slug: item.slug ?? "",
        parent_id: item.parent_id ? String(item.parent_id) : "",
        sort: item.sort ?? 0,
        activate: item.activate,
      })}
      extraColumns={columns}
      impact={(item) =>
        item.post_count
          ? `该分类关联 ${item.post_count} 篇文章。请先将文章移出此分类，再删除分类。`
          : "如果还有下级分类，请先调整其上级分类。"
      }
    />
  );
}
