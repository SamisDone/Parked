import { Paperclip } from 'lucide-react'

export function DropOverlay({ visible }: { visible: boolean }) {
  if (!visible) {
    return null
  }
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-2 z-40 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ring bg-background/90 text-sm"
    >
      <Paperclip className="size-6 text-muted-foreground" strokeWidth={1.5} />
      <p className="font-medium">Drop to attach to this task</p>
    </div>
  )
}
