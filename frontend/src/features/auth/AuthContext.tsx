import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  apiClient,
  authTokenStorage,
  onUnauthorized,
} from "../../shared/api/admin/client";
import { apiPaths } from "../../shared/api/admin/paths";
import { queryClient, queryKeys } from "../../shared/api/admin/query";
import type {
  AuthContextValue,
  AuthUser,
  LoginCredentials,
  LoginResponse,
} from "../../shared/api/admin/types";

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
  loginPath?: string;
  logoutPath?: string;
  currentUserPath?: string;
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null || !("id" in value))
    return false;
  const id = value.id;
  return (
    (typeof id === "string" && Boolean(id.trim())) || typeof id === "number"
  );
}

function assertAuthUser(value: unknown): AuthUser {
  const candidate =
    typeof value === "object" && value !== null && "user" in value
      ? value.user
      : value;
  if (!isAuthUser(candidate)) {
    throw new TypeError("当前用户接口返回了无效的数据结构");
  }
  return candidate;
}

/** 登录页和后台共用公开外观。其他查询与写入结果只属于当前会话。 */
function clearSessionCache() {
  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] !== queryKeys.appearance[0],
  });
  queryClient.getMutationCache().clear();
}

/** 恢复并管理登录会话，同步用户缓存，接收接口层的未授权通知 */
export function AuthProvider({
  children,
  loginPath = apiPaths.login,
  logoutPath = apiPaths.logout,
  currentUserPath = apiPaths.currentUser,
}: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(() =>
    Boolean(authTokenStorage.get()),
  );
  const loginPromiseRef = useRef<Promise<AuthUser> | null>(null);
  const logoutPromiseRef = useRef<Promise<void> | null>(null);

  const endSession = useCallback(() => {
    authTokenStorage.clear();
    setUser(null);
    clearSessionCache();
  }, []);

  const loadCurrentUser = useCallback(
    async (signal?: AbortSignal): Promise<AuthUser> => {
      const token = authTokenStorage.get();
      const currentUser = assertAuthUser(
        await apiClient.get<unknown>(currentUserPath, { signal }),
      );
      if (signal?.aborted || token !== authTokenStorage.get())
        throw new DOMException("会话已变更", "AbortError");
      setUser(currentUser);
      queryClient.setQueryData(queryKeys.currentUser, currentUser);
      return currentUser;
    },
    [currentUserPath],
  );

  const refreshUser = useCallback(
    async (signal?: AbortSignal): Promise<AuthUser> => {
      if (!authTokenStorage.get()) {
        endSession();
        throw new Error("当前没有登录会话");
      }
      return loadCurrentUser(signal);
    },
    [endSession, loadCurrentUser],
  );

  useEffect(() => onUnauthorized(endSession), [endSession]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const initialize = async () => {
      if (!authTokenStorage.get()) {
        if (active) setIsLoading(false);
        return;
      }

      try {
        await loadCurrentUser(controller.signal);
      } catch (error) {
        if (
          active &&
          !(error instanceof DOMException && error.name === "AbortError")
        ) {
          endSession();
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void initialize();
    return () => {
      active = false;
      controller.abort();
    };
  }, [endSession, loadCurrentUser]);

  // 复用进行中的登录请求，切换用户前清空旧会话数据
  const login = useCallback(
    (credentials: LoginCredentials): Promise<AuthUser> => {
      if (loginPromiseRef.current) return loginPromiseRef.current;

      const operation = (async () => {
        setIsLoading(true);
        try {
          const response = await apiClient.post<
            LoginResponse,
            LoginCredentials
          >(loginPath, credentials);
          if (!response.token || typeof response.token !== "string") {
            throw new TypeError("登录接口未返回有效 token");
          }

          clearSessionCache();
          authTokenStorage.set(response.token);
          if (response.user !== undefined) {
            const authenticatedUser = assertAuthUser(response.user);
            setUser(authenticatedUser);
            queryClient.setQueryData(queryKeys.currentUser, authenticatedUser);
            return authenticatedUser;
          }

          return await loadCurrentUser();
        } catch (error) {
          endSession();
          throw error;
        } finally {
          setIsLoading(false);
        }
      })();

      loginPromiseRef.current = operation;
      const release = () => {
        if (loginPromiseRef.current === operation)
          loginPromiseRef.current = null;
      };
      void operation.then(release, release);
      return operation;
    },
    [endSession, loadCurrentUser, loginPath],
  );

  // 复用进行中的注销请求，无论服务端是否成功都清理本地会话及查询缓存
  const logout = useCallback((): Promise<void> => {
    if (logoutPromiseRef.current) return logoutPromiseRef.current;

    const token = authTokenStorage.get();
    const operation = (async () => {
      setIsLoading(true);
      try {
        if (token) {
          await apiClient.post<Record<string, never>, { token: string }>(
            logoutPath,
            { token },
          );
        }
      } finally {
        endSession();
        setIsLoading(false);
      }
    })();

    logoutPromiseRef.current = operation;
    const release = () => {
      if (logoutPromiseRef.current === operation)
        logoutPromiseRef.current = null;
    };
    void operation.then(release, release);
    return operation;
  }, [endSession, logoutPath]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin:
        user?.role === "admin" || user?.roles?.includes("admin") === true,
      isLoading,
      login,
      logout,
      refreshUser,
    }),
    [isLoading, login, logout, refreshUser, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
