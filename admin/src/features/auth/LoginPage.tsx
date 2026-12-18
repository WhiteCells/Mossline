import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Banner } from "@astryxdesign/core/Banner";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useAdminTheme } from "../../shared/hooks/useAdminTheme";
import { useAuth } from "./AuthContext";
import { Button, LinkButton } from "../../shared/ui/Button";
import { messageFromError } from "../../shared/utils/normalize";

export function LoginPage() {
  const { theme, toggleTheme } = useAdminTheme();
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const from = (location.state as { from?: string } | null)?.from || "/";

  useEffect(() => setError(""), [password, username]);

  if (!isLoading && isAuthenticated) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("请输入用户名和密码。");
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await login({ username: username.trim(), password });
      navigate(from, { replace: true });
    } catch (reason) {
      setError(messageFromError(reason, "登录失败，请检查账号和密码。"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <HStack gap={1} align="center" className="login-toolbar">
        <LinkButton
          href="/"
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft aria-hidden="true" />}
        >
          返回首页
        </LinkButton>
        <Button
          variant="ghost"
          size="icon"
          aria-label={theme === "dark" ? "切换至浅色主题" : "切换至深色主题"}
          title={theme === "dark" ? "浅色主题" : "深色主题"}
          onClick={toggleTheme}
        >
          {theme === "dark" ? (
            <Sun aria-hidden="true" />
          ) : (
            <Moon aria-hidden="true" />
          )}
        </Button>
      </HStack>

      <VStack as="section" className="login-form-panel">
        <form className="login-form" onSubmit={submit} noValidate>
          <VStack gap={4}>
            <VStack gap={1} className="login-heading">
              <Text type="supporting" weight="semibold" className="login-brand">
                Mossline
              </Text>
              <Heading level={1} className="login-title">
                登录管理端
              </Heading>
            </VStack>
            {error && (
              <VStack role="alert">
                <Banner status="error" title={error} container="card" />
              </VStack>
            )}
            <TextInput
              label="用户名"
              placeholder="输入用户名"
              value={username}
              onChange={setUsername}
              autoComplete="username"
              startIcon={<UserRound aria-hidden="true" />}
              size="lg"
              width="100%"
            />
            <TextInput
              label="密码"
              placeholder="输入密码"
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              startIcon={<LockKeyhole aria-hidden="true" />}
              size="lg"
              width="100%"
            />
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              rightIcon={<ArrowRight aria-hidden="true" />}
              disabled={!username.trim() || !password}
              className="login-submit"
            >
              登录
            </Button>
          </VStack>
        </form>
      </VStack>
    </main>
  );
}
