import type { Key } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "../ui/Button";

export function DeleteSelection<T extends { id: Key }>({
  rows,
  selected,
  onDelete,
}: {
  rows: T[];
  selected: Set<Key>;
  onDelete: (item: T | "batch") => void;
}) {
  if (!selected.size) return null;
  return (
    <Button
      variant="danger"
      size="sm"
      leftIcon={<Trash2 />}
      onClick={() => {
        if (selected.size > 1) return onDelete("batch");
        const row = rows.find((item) => selected.has(item.id));
        if (row) onDelete(row);
      }}
    >
      {`删除所选 (${selected.size})`}
    </Button>
  );
}
