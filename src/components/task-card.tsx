import { useState } from 'react'
import { CircleCheck, CirclePause, CirclePlay, Ellipsis, Trash2 } from 'lucide-react'

import { DeleteTaskDialog } from '@/components/delete-task-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { StatusAction, Task } from '@/lib/api'
import { changeStatusWithToast } from '@/lib/change-status'
import { formatRelative } from '@/lib/format-time'
import { resourceCountLabel } from '@/lib/resources'
import { STATUS_LABELS } from '@/lib/tasks'

type TaskCardProps = {
  task: Task
  onOpen: () => void
  onChanged: () => void
}

export function TaskCard({ task, onOpen, onChanged }: TaskCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function changeStatus(action: StatusAction) {
    setPending(true)
    const saved = await changeStatusWithToast(task.id, action)
    setPending(false)
    if (!saved) {
      return
    }
    // Resuming is the start of working on the task, so its context opens
    // straight away instead of leaving the user on the list.
    if (action === 'resume') {
      onOpen()
    } else {
      onChanged()
    }
  }

  return (
    <li className="relative flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40">
      <div className="min-w-0 flex-1">
        <h2 className="font-medium">
          {/* The ::after overlay makes the whole card clickable while keeping
              a single real button for keyboard and screen-reader users. */}
          <button
            type="button"
            onClick={onOpen}
            className="block max-w-full truncate text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {task.title}
          </button>
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {STATUS_LABELS[task.status]} · Last updated {formatRelative(task.updatedAt)}
          {task.resourceCount > 0 && ` · ${resourceCountLabel(task.resourceCount)}`}
        </p>
        {task.nextAction.trim() !== '' && (
          <p className="mt-2 line-clamp-2 text-sm break-words">
            <span className="text-muted-foreground">Next:</span> {task.nextAction}
          </p>
        )}
      </div>

      <div className="relative z-10 -mt-1 -mr-1 flex shrink-0 items-center gap-1">
        {task.status === 'parked' && (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => changeStatus('resume')}
            aria-label={`Resume ${task.title}`}
          >
            Resume
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${task.title}`}>
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {task.status === 'parked' && (
              <DropdownMenuItem disabled={pending} onSelect={() => changeStatus('resume')}>
                <CirclePlay />
                Resume
              </DropdownMenuItem>
            )}
            {task.status === 'active' && (
              <DropdownMenuItem disabled={pending} onSelect={() => changeStatus('park')}>
                <CirclePause />
                Park
              </DropdownMenuItem>
            )}
            <DropdownMenuItem disabled={pending} onSelect={() => changeStatus('complete')}>
              <CircleCheck />
              Complete
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
              <Trash2 />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <DeleteTaskDialog
        task={task}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={onChanged}
      />
    </li>
  )
}
