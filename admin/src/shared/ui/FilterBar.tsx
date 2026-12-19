import type { ReactNode } from "react";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "./Button";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterSelectProps {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
  width?: number;
}

/** 筛选栏使用的紧凑 Astryx Selector，空字符串代表“全部”。 */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
  width = 170,
}: FilterSelectProps) {
  const normalized = options.map((option) => ({
    value: option.value === "" ? "__all__" : option.value,
    label: option.label,
  }));
  return (
    <Selector
      label={label}
      isLabelHidden
      size="sm"
      value={value === "" ? "__all__" : value}
      options={normalized}
      onChange={(next) => onChange(next === "__all__" ? "" : (next ?? ""))}
      width={width}
    />
  );
}

export interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
  actions?: ReactNode;
  activeFilterCount?: number;
  onReset?: () => void;
}

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "搜索…",
  children,
  actions,
  activeFilterCount = 0,
  onReset,
}: FilterBarProps) {
  if (
    !onSearchChange &&
    !children &&
    !actions &&
    !(activeFilterCount > 0 && onReset)
  ) {
    return null;
  }

  return (
    <HStack
      gap={3}
      align="end"
      justify="between"
      wrap="wrap"
      role="search"
      className="ui-filter-bar"
    >
      <HStack gap={2} align="end" wrap="wrap" className="ui-filter-bar__fields">
        {onSearchChange && (
          <TextInput
            type="search"
            label="搜索"
            isLabelHidden
            size="sm"
            width={300}
            value={search ?? ""}
            onChange={(value) => onSearchChange(value)}
            placeholder={searchPlaceholder}
            startIcon="search"
            hasClear
          />
        )}
        {children && (
          <HStack
            gap={2}
            align="end"
            wrap="wrap"
            className="ui-filter-bar__filters"
          >
            {children}
          </HStack>
        )}
        {activeFilterCount > 0 && onReset && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            重置筛选 ({activeFilterCount})
          </Button>
        )}
      </HStack>
      {actions && (
        <HStack
          gap={2}
          align="center"
          wrap="wrap"
          className="ui-filter-bar__actions"
        >
          {actions}
        </HStack>
      )}
    </HStack>
  );
}
