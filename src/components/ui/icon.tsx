import { cn } from 'cn'

// Glyphs from Segoe Fluent Icons, the icon font Windows 11 ships for its own
// apps. Windows 10 does not have it but has Segoe MDL2 Assets, which uses the
// same code points for every glyph listed here, so --font-icon falls back to it.
const GLYPHS = {
  add: '\uE710',
  attach: '\uE723',
  back: '\uE72B',
  cancel: '\uE711',
  checkmark: '\uE73E',
  chevronDown: '\uE70D',
  chevronRight: '\uE76C',
  close: '\uE8BB',
  completed: '\uE930',
  delete: '\uE74D',
  document: '\uE8A5',
  edit: '\uE70F',
  error: '\uE783',
  folder: '\uE8B7',
  info: '\uE946',
  link: '\uE71B',
  more: '\uE712',
  newFolder: '\uE8F4',
  openFile: '\uE8E5',
  openFolder: '\uED25',
  openInNew: '\uE8A7',
  pause: '\uE769',
  pin: '\uE718',
  play: '\uE768',
  refresh: '\uE72C',
  search: '\uE721',
  settings: '\uE713',
  sort: '\uE8CB',
  taskList: '\uE8FD',
  warning: '\uE7BA',
} as const

export type IconName = keyof typeof GLYPHS

type IconProps = {
  name: IconName
  className?: string
}

export function Icon({ name, className }: IconProps) {
  return (
    <span
      aria-hidden
      data-slot="icon"
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center font-icon text-base select-none',
        className,
      )}
    >
      {GLYPHS[name]}
    </span>
  )
}
