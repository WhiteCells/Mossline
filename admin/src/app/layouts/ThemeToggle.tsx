import { Moon, Sun } from "lucide-react";
import { Button } from "../../shared/ui/Button";
import { useAdminTheme } from "../../shared/hooks/useAdminTheme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useAdminTheme();
  const target = theme === "dark" ? "浅色主题" : "深色主题";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`切换至${target}`}
      title={target}
      onClick={toggleTheme}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
