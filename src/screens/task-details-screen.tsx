import { useCallback, useState, type ReactNode } from 'react'
import { ArrowLeft, CircleCheck, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { DeleteTaskDialog } from '@/components/delete-task-dialog'
import { LoadError } from '@/components/load-error'
import { Button } from '@/components/ui/button'
import { useLoad } from '@/hooks/use-load'
import { changeTaskStatus, errorMessage, getTask } from '@/lib/api'
import { formatDateTime, formatRelative } from '@/lib/format-time'
import { STATUS_LABELS } from '@/lib/tasks'
import { useNavigation, type ListScreen } from '@/store/navigation'

type TaskDetailsScreenProps = {
  taskId: string
  returnTo: ListScreen
}

export function TaskDetailsScreen({ taskId, returnTo }: TaskDetailsScreenProps) {
  const navigate = useNavigation((state) => state.navigate)
  const load = useCallback(() => getTask(taskId), [taskId])
  const { data: task, error, reload } = useLoad(load)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [completing, setCompleting] = useState(false)

  const goBack = () => navigate({ name: returnTo })
  const edit = () => navigate({ name: 'edit', taskId, returnTo })

  if (error) {
    return <LoadError message={error} onRetry={reload} onBack={goBack} />
  }
  if (!task) {
    return null
  }

  async function complete() {
    setCompleting(true)
    try {
      await changeTaskStatus(taskId, 'complete')
      toast.success('Task completed')
      navigate({ name: 'home' })
    } catch (error) {
      toast.error(errorMessage(error))
      setCompleting(false)
    }
  }

  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-8 p-4 sm:p-6">
      <header className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="-ml-2 self-start" onClick={goBack}>
          <ArrowLeft />
          Back
        </Button>
        <h1 className="text-xl font-semibold text-balance break-words">{task.title}</h1>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <Meta term="Status" value={STATUS_LABELS[task.status]} />
          <Meta term="Created" value={formatDateTime(task.createdAt)} />
          <Meta term="Last updated" value={formatRelative(task.updatedAt)} />
          {task.completedAt && <Meta term="Completed" value={formatDateTime(task.completedAt)} />}
        </dl>
      </header>

      <Section title="Where I stopped" text={task.progressNote} emptyText="No progress note saved." />

      <Section title="Next action" text={task.nextAction} emptyText="No next action saved.">
        <Button variant="link" className="h-auto self-start p-0" onClick={edit}>
          Add a next action
        </Button>
      </Section>

      <div className="flex flex-wrap gap-2 border-t pt-6">
        {task.status !== 'completed' && (
          <Button onClick={complete} disabled={completing}>
            <CircleCheck />
            Complete
          </Button>
        )}
        <Button variant="outline" onClick={edit}>
          <Pencil />
          Edit
        </Button>
        <Button variant="destructive" className="ml-auto" onClick={() => setDeleteOpen(true)}>
          <Trash2 />
          Delete
        </Button>
      </div>

      <DeleteTaskDialog
        task={task}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={goBack}
      />
    </article>
  )
}

function Meta({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex gap-1">
      <dt>{term}:</dt>
      <dd className="text-foreground">{value}</dd>
    </div>
  )
}

type SectionProps = {
  title: string
  text: string
  emptyText: string
  // Shown under the empty text to offer a way to fill the section in.
  children?: ReactNode
}

function Section({ title, text, emptyText, children }: SectionProps) {
  const empty = text.trim() === ''
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      {empty ? (
        <>
          <p className="text-sm text-muted-foreground">{emptyText}</p>
          {children}
        </>
      ) : (
        <p className="text-sm whitespace-pre-wrap break-words">{text}</p>
      )}
    </section>
  )
}
