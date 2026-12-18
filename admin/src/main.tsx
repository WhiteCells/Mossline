import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initializeAdminTheme } from "./shared/hooks/useAdminTheme";
import { AdminRoot } from "./app/AdminRoot";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-matcha/fonts.css";
import "./theme/mossline.css";
import "./app/styles/index.css";

initializeAdminTheme();

const root = document.getElementById("root");
if (!root) throw new Error("缺少 React 应用挂载节点 #root");

createRoot(root).render(
  <StrictMode>
    <AdminRoot />
  </StrictMode>,
);
