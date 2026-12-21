import { PrimaryCell } from "../../../shared/ui/TableCells";
import type { DataTableColumn } from "../../../shared/ui/DataTable";
import type { Moment } from "../../../shared/types/content";
import { apiPaths } from "../../../shared/api/admin/paths";
import { formatDate } from "../../../shared/utils/format";
import { StatusBadge } from "../../../shared/content/status";
import { ContentListPage } from "../../../shared/content/ContentListPage";

const columns: DataTableColumn<Moment>[] = [
  {
    key: "content",
    header: "内容",
    cell: (item) => (
      <PrimaryCell
        title={item.content.replace(/[#>*_`[\]]/g, "").slice(0, 70) || "无正文"}
        detail={formatDate(item.published_at || item.created_at)}
      />
    ),
  },
  {
    key: "visibility",
    header: "可见性",
    cell: (item) => <StatusBadge status={item.visibility} />,
  },
  {
    key: "status",
    header: "状态",
    cell: (item) => <StatusBadge status={item.status} />,
  },
  {
    key: "updated_at",
    header: "更新时间",
    sortable: true,
    cell: (item) => formatDate(item.updated_at),
  },
];

export function MomentsPage() {
  return (
    <ContentListPage<Moment>
      singular="动态"
      endpoint={apiPaths.moments}
      queryKey="moments"
      listKeys={["items", "moments"]}
      columns={columns}
      newPath="/moments/new"
      editPath={(item) => `/moments/${item.id}/edit`}
    />
  );
}
