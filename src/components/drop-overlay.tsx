import { Icon } from '@/components/ui/icon'

export function DropOverlay({ visible }: { visible: boolean }) {
  if (!visible) {
    return null
  }
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-2 z-40 flex flex-col items-center justify-center gap-3 rounded-[8px] border-2 border-dashed border-primary bg-layer/95"
    >
      <Icon name="attach" className="size-8 text-[32px] text-accent-text" />
      <p className="text-body-strong">Drop to attach to this task</p>
    </div>
  )
}
