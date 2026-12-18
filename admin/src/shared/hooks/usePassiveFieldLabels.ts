import { useEffect } from "react";

const interactive =
  "a[href], button, input, select, textarea, [contenteditable], [tabindex]";

function handleFieldLabelClick(event: MouseEvent) {
  const { target } = event;
  if (!(target instanceof Element)) return;

  const label = target.closest("label");
  if (label?.control) {
    const control = target.closest(interactive);
    if (control && label.contains(control)) return;
    // 保留 label 与控件的语义关联，只取消浏览器的点击转发。
    event.preventDefault();
    return;
  }

  // Astryx 的说明文字独立于 label，并通过组件事件转发点击。
  const description = target.closest("span[id][data-pressable-container]");
  if (!description) return;
  const nestedControl = target.closest(interactive);
  if (nestedControl && description.contains(nestedControl)) return;
  const field = description.closest(
    ".astryx-field, .astryx-checkbox-input, .astryx-switch-field",
  );
  const isFieldDescription = Array.from(
    field?.querySelectorAll("label") ?? [],
  ).some((item) =>
    item.control
      ?.getAttribute("aria-describedby")
      ?.split(/\s+/)
      .includes(description.id),
  );
  if (isFieldDescription) event.stopPropagation();
}

/** 通过同一个捕获监听处理所有表单，也覆盖挂载到页面其他位置的弹窗。 */
export function usePassiveFieldLabels() {
  useEffect(() => {
    document.addEventListener("click", handleFieldLabelClick, true);
    return () =>
      document.removeEventListener("click", handleFieldLabelClick, true);
  }, []);
}
