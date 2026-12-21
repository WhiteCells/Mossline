export type ListKind = "unordered" | "ordered" | "task";

interface ListLevel {
  indent: number;
  count: number;
  childIndent: number;
}

/** 按行转换列表。子项缩进对齐父项正文，兼容有序编号跨入两位数。 */
export function formatList(
  value: string,
  start: number,
  end: number,
  kind: ListKind,
) {
  const lineStart = value.slice(0, start).lastIndexOf("\n") + 1;
  const placeholder = kind === "task" ? "待办事项" : "列表项";
  if (start === end) {
    const marker =
      kind === "ordered" ? "1. " : kind === "task" ? "- [ ] " : "- ";
    const newline = value.slice(lineStart, start).trim() ? "\n" : "";
    const prefix = value.slice(0, start) + newline + marker;
    return {
      value: prefix + placeholder + value.slice(end),
      selectionStart: prefix.length,
      selectionEnd: prefix.length + placeholder.length,
    };
  }

  const levels: ListLevel[] = [];
  const block = value
    .slice(lineStart, end)
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;
      const body = line.trimStart();
      const indent = line
        .slice(0, line.length - body.length)
        .replaceAll("\t", "    ").length;
      while ((levels.at(-1)?.indent ?? -1) > indent) levels.pop();
      let level = levels.at(-1);
      if (level?.indent !== indent) {
        level = { indent, count: 0, childIndent: 0 };
        levels.push(level);
      }
      const offset = levels.at(-2)?.childIndent ?? indent;
      const marker = kind === "ordered" ? `${++level.count}. ` : "- ";
      level.childIndent = offset + marker.length;

      const previous = /^(?:[-+*]|\d{1,9}[.)])\s+(?:\[([ xX])\]\s+)?/.exec(
        body,
      );
      const task = kind === "task" ? `[${previous?.[1] ?? " "}] ` : "";
      return (
        " ".repeat(offset) +
        marker +
        task +
        body.slice(previous?.[0].length ?? 0)
      );
    })
    .join("\n");

  return {
    value: value.slice(0, lineStart) + block + value.slice(end),
    selectionStart: lineStart,
    selectionEnd: lineStart + block.length,
  };
}
