import { HStack } from "@astryxdesign/core/HStack";
import { Pagination as AstryxPagination } from "@astryxdesign/core/Pagination";
import { Text } from "@astryxdesign/core/Text";

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(page, 1), pageCount);
  const first = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const last = Math.min(safePage * pageSize, total);

  return (
    <HStack
      gap={3}
      justify="between"
      align="center"
      wrap="wrap"
      className="ui-pagination"
    >
      <Text type="supporting">
        显示 {first}–{last}，共 {total} 项
      </Text>
      <AstryxPagination
        page={safePage}
        onChange={onPageChange}
        totalItems={total}
        totalPages={pageCount}
        pageSize={pageSize}
        pageSizeOptions={pageSizeOptions}
        onPageSizeChange={onPageSizeChange}
        size="sm"
        label="分页"
      />
    </HStack>
  );
}
