import { QueryClientProvider } from "@tanstack/react-query";
import { Link, BrowserRouter } from "react-router-dom";
import { Theme } from "@astryxdesign/core/theme";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import zhCN from "@astryxdesign/core/locales/zh-CN.generated.js";
import { LinkProvider } from "@astryxdesign/core/Link";
import { useAdminTheme } from "../shared/hooks/useAdminTheme";
import { useFieldFocusOrigin } from "../shared/hooks/useFieldFocusOrigin";
import { usePassiveFieldLabels } from "../shared/hooks/usePassiveFieldLabels";
import App from "./App";
import { AuthProvider } from "../features/auth/AuthContext";
import { ToastProvider } from "../shared/ui/Toast";
import { queryClient } from "../shared/api/query";
import { mosslineTheme } from "../theme/mossline";

export function AdminRoot() {
  const { theme } = useAdminTheme();
  useFieldFocusOrigin();
  usePassiveFieldLabels();
  return (
    <InternationalizationProvider locale="zh-CN" messages={{ "zh-CN": zhCN }}>
      <Theme theme={mosslineTheme} mode={theme}>
        <LinkProvider component={Link}>
          <QueryClientProvider client={queryClient}>
            <BrowserRouter basename="/admin">
              <ToastProvider>
                <AuthProvider>
                  <App />
                </AuthProvider>
              </ToastProvider>
            </BrowserRouter>
          </QueryClientProvider>
        </LinkProvider>
      </Theme>
    </InternationalizationProvider>
  );
}
