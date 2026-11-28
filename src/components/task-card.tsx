import { useState } from 'react'
import { CircleCheck, Ellipsis, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { DeleteTaskDialog } from '@/components/delete-task-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { changeTaskStatus, errorMessage, type Task } from '@/lib/api'
import { formatRelative } from '@/lib/format-time'
import { STATUS_LABELS } from '@/lib/tasks'

type TaskCardProps = {
  task: Task
  onOpen: () => void
  onChanged: () => void
}

export function TaskCard({ task, onOpen, onChanged }: TaskCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)

  async function complete() {
    try {
      await changeTaskStatus(task.id, 'complete')
      toast.success('Task completed')
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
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
        </p>
        {task.nextAction.trim() !== '' && (
          <p className="mt-2 line-clamp-2 text-sm break-words">
            <span className="text-muted-foreground">Next:</span> {task.nextAction}
          </p>
        )}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="relative z-10 -mt-1 -mr-1"
            aria-label={`Actions for ${task.title}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={complete}>
            <CircleCheck />
            Complete
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteTaskDialog
        task={task}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={onChanged}
      />
    </li>
  )
}
