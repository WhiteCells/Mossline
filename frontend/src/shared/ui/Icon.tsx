import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Info,
  Leaf,
  Menu,
  Moon,
  Pin,
  Search,
  Sun,
  User,
  X,
} from "lucide-react";

const icons = {
  pin: Pin,
  info: Info,
  search: Search,
  menu: Menu,
  close: X,
  sun: Sun,
  moon: Moon,
  user: User,
  arrow: ArrowRight,
  down: ChevronDown,
  leaf: Leaf,
  arrowLeft: ArrowLeft,
  calendar: Calendar,
  copy: Copy,
  check: Check,
};

interface IconProps {
  name: keyof typeof icons;
  label?: string;
  size?: number | string;
  strokeWidth?: number;
}

export function Icon({ name, label, size = 20, strokeWidth = 1.8 }: IconProps) {
  const Glyph = icons[name];
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth}
      style={name === "pin" ? { transform: "rotate(45deg)" } : undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
