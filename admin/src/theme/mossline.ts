import { defineTheme } from "@astryxdesign/core/theme";
import { matchaTheme } from "@astryxdesign/theme-matcha/built";
import "../astryx-themes";
import { brand } from "../../../frontend/brand";

const fieldFocus = brand.components["text-input"].base;

export const mosslineTheme = defineTheme({
  ...brand,
  extends: matchaTheme,
  components: {
    ...brand.components,
    "text-area": { base: fieldFocus },
    selector: { "variant:input": fieldFocus },
    "date-range-input": { base: fieldFocus },
    "date-time-input-date-segment": { base: fieldFocus },
    "date-time-input-time-segment": { base: fieldFocus },
    "checkbox-input": {
      base: { "--focus-outline-color": "var(--color-field-focus)" },
    },
    "switch-field": {
      base: { "--focus-outline-color": "var(--color-field-focus)" },
    },
    "side-nav": { base: { maxWidth: "clamp(10.75rem, 16vw, 12.5rem)" } },
    "side-nav-item": {
      base: { borderRadius: "var(--radius-element)" },
    },
    "top-nav-heading": {
      base: { maxWidth: "min(44vw, 28rem)" },
    },
    "top-nav": {
      base: {
        minBlockSize: "3.25rem",
        paddingBlock: "var(--spacing-1)",
        paddingInline: "var(--spacing-4)",
      },
      "mode:mobile-bar": { paddingInline: "var(--spacing-2)" },
    },
  },
});
