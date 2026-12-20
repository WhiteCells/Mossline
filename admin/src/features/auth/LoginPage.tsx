import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Banner } from "@astryxdesign/core/Banner";
import { Button as AstryxButton } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { useAnnounce } from "@astryxdesign/core/hooks";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useAdminTheme } from "../../shared/hooks/useAdminTheme";
import { useAuth } from "./AuthContext";
import { Button } from "../../shared/ui/Button";
import { messageFromError } from "../../shared/utils/normalize";
import { publicHomeUrl } from "../../shared/utils/publicSite";
import { mosslineTheme } from "../../theme/mossline";

// Apply the theme colors on first render, even before scoped theme rules match.
const loginSubmitColors = {
  "--color-accent": mosslineTheme.localTokens?.["--color-primary-action"],
  "--color-on-accent": mosslineTheme.tokens["--color-on-accent"],
} as CSSProperties;

export function LoginPage() {
  const { theme, toggleTheme } = useAdminTheme();
  const { login, isAuthenticated, isLoading } = useAuth();
  const announce = useAnnounce();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const from = (location.state as { from?: string } | null)?.from || "/";

  useEffect(() => setError(""), [password, username]);

  if (!isLoading && isAuthenticated) return <Navigate to={from} replace />;

  function showError(message: string) {
    setError(message);
    announce(message);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) {
      showError("请输入用户名和密码。");
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await login({ username: username.trim(), password });
      navigate(from, { replace: true });
    } catch (reason) {
      showError(messageFromError(reason, "登录失败，请检查账号和密码。"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      {error && (
        <VStack className="login-error-notice">
          <Banner
            status="error"
            title={error}
            elevation="med"
            isDismissable
            dismissLabel="关闭错误提示"
            onDismiss={() => setError("")}
          />
        </VStack>
      )}
      <VStack gap={4} width="100%" maxWidth="22rem">
        <Text
          as="p"
          type="display-2"
          color="accent"
          weight="semibold"
          justify="center"
        >
          Mossline
        </Text>

        <VStack
          as="section"
          aria-labelledby="login-title"
          gap={4}
          paddingBlockStart={4}
          paddingBlockEnd={6}
          className="login-form-panel"
        >
          <header className="login-heading">
            <AstryxButton
              as="a"
              href={publicHomeUrl()}
              label="返回站点"
              tooltip="返回站点"
              variant="ghost"
              size="md"
              isIconOnly
              icon={<ArrowLeft aria-hidden="true" />}
              className="login-back-link"
            />
            <Heading id="login-title" level={1} justify="center">
              登录管理端
            </Heading>
            <Button
              variant="ghost"
              size="icon"
              className="login-theme-toggle"
              aria-label={
                theme === "dark" ? "切换至浅色主题" : "切换至深色主题"
              }
              title={theme === "dark" ? "浅色主题" : "深色主题"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? (
                <Sun aria-hidden="true" />
              ) : (
                <Moon aria-hidden="true" />
              )}
            </Button>
          </header>

          <form className="login-form" onSubmit={submit} noValidate>
            <VStack gap={4}>
              <TextInput
                label="用户名"
                value={username}
                onChange={setUsername}
                autoComplete="username"
                size="lg"
                width="100%"
              />
              <TextInput
                label="密码"
                type="password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                size="lg"
                width="100%"
              />
              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={!username.trim() || !password}
                className="login-submit"
                style={loginSubmitColors}
              >
                登录
              </Button>
            </VStack>
          </form>
        </VStack>
      </VStack>
    </main>
  );
}
