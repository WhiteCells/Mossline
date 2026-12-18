import { useEffect } from "react";

/** 区分点击或触摸聚焦与 Tab 导航。输入文字时保留原来的焦点样式。 */
export function useFieldFocusOrigin() {
  useEffect(() => {
    const root = document.documentElement;
    const onPointerDown = () => {
      root.dataset.fieldFocusOrigin = "pointer";
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") root.dataset.fieldFocusOrigin = "keyboard";
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      delete root.dataset.fieldFocusOrigin;
    };
  }, []);
}
