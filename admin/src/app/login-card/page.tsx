// Copyright (c) Meta Platforms, Inc. and affiliates.

import { useState, type FormEvent } from "react";
import { ArrowLeft, Leaf } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { useAnnounce } from "@astryxdesign/core/hooks";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useAuth } from "../../features/auth/AuthContext";
import { isApiError } from "../../shared/api/api";
import { LinkButton } from "../../shared/ui/Button";
import { messageFromError } from "../../shared/utils/normalize";
import { publicHomeUrl } from "../../shared/utils/publicSite";
import { ThemeToggle } from "../layouts/ThemeToggle";

export default function LoginPage({ siteTitle }: { siteTitle?: string }) {
  const { login, isAuthenticated, isLoading } = useAuth();
  const announce = useAnnounce();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{
    message: string;
    invalidCredentials: boolean;
  }>();
  const canSubmit = Boolean(username.trim() && password);
  const from = (location.state as { from?: string } | null)?.from || "/";

  if (isLoading && !submitting) return null;
  if (!isLoading && isAuthenticated) return <Navigate to={from} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !canSubmit) return;
    setSubmitting(true);
    setError(undefined);
    try {
      await login({ username: username.trim(), password });
    } catch (reason) {
      const message = messageFromError(reason, "登录失败，请检查账号和密码。");
      setError({
        message,
        invalidCredentials: isApiError(reason) && reason.isUnauthorized,
      });
      announce(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Center role="main" axis="both" padding={6} minHeight="100svh">
      <VStack gap={4} hAlign="center" width="100%" maxWidth="25rem">
        <VStack gap={2} hAlign="center" width="100%">
          <Icon icon={Leaf} size="lg" />
          <Text
            type="body"
            weight="bold"
            size="lg"
            justify="center"
            maxLines={1}
            style={{ minHeight: "1lh", maxWidth: "100%" }}
          >
            {siteTitle}
          </Text>
        </VStack>

        <Card padding={8} width="100%">
          <form
            method="post"
            aria-label="登录管理端"
            onSubmit={submit}
            onInput={() => setError(undefined)}
            noValidate
          >
            <VStack gap={4} hAlign="stretch">
              <VStack gap={1} hAlign="center">
                <Heading level={2} accessibilityLevel={1}>
                  欢迎回来
                </Heading>
                <Text
                  id="login-message"
                  type="body"
                  color="secondary"
                  size="sm"
                  justify="center"
                  style={
                    error ? { color: "var(--color-text-error)" } : undefined
                  }
                >
                  {error?.message ?? "使用站点账号登录管理端"}
                </Text>
              </VStack>

              <VStack gap={2}>
                <TextInput
                  label="用户名或邮箱"
                  isLabelHidden
                  placeholder="用户名或邮箱"
                  htmlName="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  hasAutoCorrect={false}
                  hasSpellCheck={false}
                  aria-describedby={error && "login-message"}
                  value={username}
                  onChange={setUsername}
                  size="lg"
                />
                <TextInput
                  label="密码"
                  isLabelHidden
                  placeholder="密码"
                  htmlName="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={setPassword}
                  size="lg"
                  aria-describedby={error && "login-message"}
                  status={
                    error?.invalidCredentials ? { type: "error" } : undefined
                  }
                />
              </VStack>

              <Button
                type="submit"
                label="登录"
                variant="primary"
                size="lg"
                isLoading={submitting}
                isDisabled={!canSubmit}
              />
            </VStack>
          </form>
        </Card>

        <HStack as="footer" gap={2} align="center" justify="center">
          <LinkButton
            href={publicHomeUrl()}
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft aria-hidden="true" />}
          >
            返回站点
          </LinkButton>
          <ThemeToggle />
        </HStack>
      </VStack>
    </Center>
  );
}
