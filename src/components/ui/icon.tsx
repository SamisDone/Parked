import { cn } from 'cn'
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleX,
  Ellipsis,
  ExternalLink,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Info,
  Link,
  ListTodo,
  Paperclip,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  RotateCw,
  Search,
  Settings,
  Trash2,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react'

import { isWindows } from '@/lib/platform'

// Each icon has a glyph from Segoe Fluent Icons, the icon font Windows 11
// ships for its own apps, and a Lucide drawing for Linux, which has no such
// font. Windows 10 lacks Segoe Fluent Icons but has Segoe MDL2 Assets with
// the same code points for every glyph listed here, so --font-icon falls
// back to it.
const ICONS = {
  add: ['', Plus],
  attach: ['', Paperclip],
  back: ['', ArrowLeft],
  cancel: ['', X],
  checkmark: ['', Check],
  chevronDown: ['', ChevronDown],
  chevronRight: ['', ChevronRight],
  close: ['', X],
  completed: ['', CircleCheck],
  delete: ['', Trash2],
  document: ['', FileText],
  edit: ['', Pencil],
  error: ['', CircleX],
  folder: ['', Folder],
  info: ['', Info],
  link: ['', Link],
  more: ['', Ellipsis],
  newFolder: ['', FolderPlus],
  openFile: ['', FilePlus],
  openFolder: ['', FolderOpen],
  openInNew: ['', ExternalLink],
  pause: ['', Pause],
  pin: ['', Pin],
  play: ['', Play],
  refresh: ['', RotateCw],
  search: ['', Search],
  settings: ['', Settings],
  sort: ['', ArrowUpDown],
  taskList: ['', ListTodo],
  warning: ['', TriangleAlert],
} as const satisfies Record<string, readonly [string, LucideIcon]>

export type IconName = keyof typeof ICONS

type IconProps = {
  name: IconName
  className?: string
}

// Callers size icons with font-size, as the glyphs need, so the drawing is
// sized in em to follow the same classes.
export function Icon({ name, className }: IconProps) {
  const [glyph, Drawing] = ICONS[name]
  return (
    <span
      aria-hidden
      data-slot="icon"
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center text-base select-none',
        isWindows && 'font-icon',
        className,
      )}
    >
      {isWindows ? glyph : <Drawing className="size-[1em]" strokeWidth={1.75} />}
    </span>
  )
}
