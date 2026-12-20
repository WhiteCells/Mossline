import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  FileText,
  Folder,
  Github,
  Heart,
  House,
  Info,
  Leaf,
  Link2,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Pin,
  Search,
  Sparkles,
  Sprout,
  Sun,
  Tag,
  User,
  X,
} from 'lucide-react'

const icons = {
  home: House,
  file: FileText,
  folder: Folder,
  tag: Tag,
  pin: Pin,
  link: Link2,
  info: Info,
  search: Search,
  menu: Menu,
  close: X,
  sun: Sun,
  moon: Moon,
  user: User,
  arrow: ArrowRight,
  down: ChevronDown,
  eye: Eye,
  message: MessageSquare,
  clock: Clock,
  leaf: Leaf,
  mail: Mail,
  up: ArrowUp,
  heart: Heart,
  spark: Sparkles,
  github: Github,
  book: BookOpen,
  arrowDown: ArrowDown,
  arrowLeft: ArrowLeft,
  calendar: Calendar,
  sprout: Sprout,
  copy: Copy,
  check: Check,
}

interface IconProps {
  name: keyof typeof icons
  label?: string
  size?: number | string
  strokeWidth?: number
}

export function Icon({ name, label, size = 20, strokeWidth = 1.8 }: IconProps) {
  const Glyph = icons[name]
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth}
      style={name === 'pin' ? { transform: 'rotate(45deg)' } : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
