import "../../theme/admin/mossline.css";
import "./styles/index.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { Theme } from "@astryxdesign/core/theme";
import { AuthProvider } from "../../features/auth/AuthContext";
import { queryClient } from "../../shared/api/admin/query";
import { useFieldFocusOrigin } from "../../shared/hooks/useFieldFocusOrigin";
import { useTheme } from "../../shared/hooks/useTheme";
import { ToastProvider } from "../../shared/ui/Toast";
import { mosslineTheme } from "../../theme/admin/mossline.js";
import AdminRoutes from "./AdminRoutes";

export default function AdminApp() {
  const { theme } = useTheme();
  useFieldFocusOrigin();

  return (
    <Theme theme={mosslineTheme} mode={theme}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <AdminRoutes />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </Theme>
  );
}
