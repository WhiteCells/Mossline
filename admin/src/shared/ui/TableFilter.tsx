import { useState, type ReactNode } from "react";
import { Search, type LucideIcon } from "lucide-react";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Popover } from "@astryxdesign/core/Popover";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "./Button";

export interface FilterOption {
  value: string;
  label: string;
}

export interface TableSearchProps {
  value: string;
  onSubmit: (value: string) => void;
  placeholder: string;
}

export function TableSearch({
  value,
  onSubmit,
  placeholder,
}: TableSearchProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  return (
    <Popover
      label={placeholder}
      presentation="adaptive"
      isOpen={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        setOpen(next);
      }}
      content={
        open && (
          <form
            className="ui-table-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit(draft.trim());
              setOpen(false);
            }}
          >
            <TextInput
              type="search"
              label={placeholder}
              isLabelHidden
              size="sm"
              width="100%"
              value={draft}
              onChange={setDraft}
              placeholder={placeholder}
              startIcon="search"
              hasClear
            />
            <Button size="sm" type="submit">
              确认搜索
            </Button>
          </form>
        )
      }
    >
      <IconButton
        label={placeholder}
        variant={value ? "secondary" : "ghost"}
        size="sm"
        icon={<Search aria-hidden="true" size={16} />}
      />
    </Popover>
  );
}

interface TableFilterProps {
  label: string;
  icon: LucideIcon;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
  state?: ReactNode;
}

/** 使用同一种列头触发器与选择器。异步选项就绪后才渲染可操作的字段。 */
export function TableFilter({
  label,
  icon: Icon,
  value,
  options,
  onChange,
  state,
}: TableFilterProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      label={label}
      presentation="adaptive"
      isOpen={open}
      onOpenChange={setOpen}
      content={
        open &&
        (state ?? (
          <Selector
            label={label}
            isLabelHidden
            size="sm"
            placeholder={value || label}
            value={value || "__all__"}
            options={options.map((option) => ({
              ...option,
              value: option.value || "__all__",
            }))}
            onChange={(next) => {
              onChange(next === "__all__" ? "" : (next ?? ""));
              setOpen(false);
            }}
            width={240}
          />
        ))
      }
    >
      <IconButton
        label={label}
        variant={value ? "secondary" : "ghost"}
        size="sm"
        icon={<Icon aria-hidden="true" size={16} />}
      />
    </Popover>
  );
}
