import { useState } from 'react'

import { DeleteTaskDialog } from '@/components/delete-task-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icon } from '@/components/ui/icon'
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

  const active = task.status === 'active'

  return (
    <li className="relative flex items-center gap-4 rounded-[4px] border border-card-stroke bg-card px-4 py-3 transition-colors duration-[83ms] hover:bg-card-hover">
      <Icon
        name={active ? 'play' : 'pin'}
        className={`size-5 text-xl ${active ? 'text-accent-text' : 'text-muted-foreground'}`}
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-body-strong">
          {/* The ::after overlay makes the whole card clickable while keeping
              a single real button for keyboard and screen-reader users. */}
          <button
            type="button"
            onClick={onOpen}
            className="block max-w-full truncate text-left outline-none after:absolute after:inset-0 after:rounded-[4px] focus-visible:after:outline-2 focus-visible:after:outline-ring"
          >
            {task.title}
          </button>
        </h2>
        {task.nextAction.trim() !== '' && (
          <p className="line-clamp-2 break-words text-muted-foreground">Next: {task.nextAction}</p>
        )}
        <p className="mt-0.5 text-caption text-tertiary-foreground">
          <span className={active ? 'text-accent-text' : undefined}>
            {STATUS_LABELS[task.status]}
          </span>{' '}
          · Last updated {formatRelative(task.updatedAt)}
          {task.resourceCount > 0 && ` · ${resourceCountLabel(task.resourceCount)}`}
        </p>
      </div>

      <div className="relative z-10 flex shrink-0 items-center gap-1">
        {task.status === 'parked' && (
          // Narrow windows keep the room for the title; Resume is also in
          // the menu next to it.
          <Button
            variant="outline"
            className="max-sm:hidden"
            disabled={pending}
            onClick={() => changeStatus('resume')}
            aria-label={`Resume ${task.title}`}
          >
            Resume
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Actions for ${task.title}`}>
              <Icon name="more" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {task.status === 'parked' && (
              <DropdownMenuItem disabled={pending} onSelect={() => changeStatus('resume')}>
                <Icon name="play" />
                Resume
              </DropdownMenuItem>
            )}
            {task.status === 'active' && (
              <DropdownMenuItem disabled={pending} onSelect={() => changeStatus('park')}>
                <Icon name="pause" />
                Park
              </DropdownMenuItem>
            )}
            <DropdownMenuItem disabled={pending} onSelect={() => changeStatus('complete')}>
              <Icon name="completed" />
              Complete
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
              <Icon name="delete" />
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
