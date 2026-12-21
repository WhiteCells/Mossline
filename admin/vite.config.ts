import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { themeHead } from "../frontend/themeHead";
import { adminTheme } from "../frontend/brand";

const apiTarget = process.env.ML_DEV_API_TARGET || "http://localhost:8081";

export default defineConfig({
  base: adminTheme.base,
  resolve: { dedupe: ["react", "@astryxdesign/core", "mermaid"] },
  plugins: [react(), themeHead(adminTheme)],
  server: {
    port: 5174,
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: true,
      },
      "/uploads": {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
