import type { DataTableColumn } from "../../shared/ui/DataTable";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { Moment } from "../../shared/types/content";
import { apiPaths } from "../../shared/api/paths";
import { formatDate } from "../../shared/utils/format";
import { StatusBadge } from "../../shared/content/status";
import { ContentListPage } from "../../shared/content/ContentListPage";

const columns: DataTableColumn<Moment>[] = [
  {
    key: "content",
    header: "内容",
    cell: (item) => (
      <VStack gap={0} className="table-primary">
        <Text weight="medium" maxLines={1}>
          {item.content.replace(/[#>*_`[\]]/g, "").slice(0, 70) || "无正文"}
        </Text>
        <Text type="supporting">
          {formatDate(item.published_at || item.created_at)}
        </Text>
      </VStack>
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
    hideBelow: "tablet",
    cell: (item) => formatDate(item.updated_at),
  },
];

export function MomentsPage() {
  return (
    <ContentListPage<Moment>
      title="动态管理"
      description="管理片刻动态的内容、可见性和发布状态。"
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
