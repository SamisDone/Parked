import { useCallback, useState, type ReactNode } from 'react'

import { DeleteTaskDialog } from '@/components/delete-task-dialog'
import { LoadError } from '@/components/load-error'
import { TaskResources } from '@/components/task-resources'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useLoad } from '@/hooks/use-load'
import { getTask, listResources, type StatusAction } from '@/lib/api'
import { changeStatusWithToast } from '@/lib/change-status'
import { formatDateTime, formatRelative } from '@/lib/format-time'
import { STATUS_LABELS } from '@/lib/tasks'
import { useNavigation, type ListScreen } from '@/store/navigation'

type TaskDetailsScreenProps = {
  taskId: string
  returnTo: ListScreen
}

export function TaskDetailsScreen({ taskId, returnTo }: TaskDetailsScreenProps) {
  const navigate = useNavigation((state) => state.navigate)
  const load = useCallback(() => Promise.all([getTask(taskId), listResources(taskId)]), [taskId])
  const { data, error, reload } = useLoad(load)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [pending, setPending] = useState(false)

  const goBack = () => navigate({ name: returnTo })
  const edit = () => navigate({ name: 'edit', taskId, returnTo })

  if (error) {
    return <LoadError message={error} onRetry={reload} onBack={goBack} />
  }
  if (!data) {
    return null
  }
  const [task, resources] = data

  async function changeStatus(action: StatusAction) {
    setPending(true)
    const saved = await changeStatusWithToast(taskId, action)
    setPending(false)
    if (!saved) {
      return
    }
    if (action === 'complete') {
      navigate({ name: 'home' })
      return
    }
    // A reopened task belongs to the main list now, so Back should lead there
    // rather than to the completed archive it just left.
    if (action === 'reopen') {
      navigate({ name: 'details', taskId, returnTo: 'home' })
    }
    reload()
  }

  return (
    <article className="mx-auto flex w-full max-w-250 flex-col gap-7 px-5 pt-5 pb-9 sm:px-9">
      <header className="flex flex-col gap-1">
        <Button variant="ghost" size="sm" className="-ml-2.5 self-start" onClick={goBack}>
          <Icon name="back" className="text-xs" />
          Back
        </Button>
        <h1 data-selectable className="mt-2 text-title text-balance break-words">{task.title}</h1>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
          <Meta
            term="Status"
            value={STATUS_LABELS[task.status]}
            highlight={task.status === 'active'}
          />
          <Meta term="Created" value={formatDateTime(task.createdAt)} />
          <Meta term="Last updated" value={formatRelative(task.updatedAt)} />
          {task.completedAt && <Meta term="Completed" value={formatDateTime(task.completedAt)} />}
        </dl>
      </header>

      <Section
        title="Where I stopped"
        text={task.progressNote}
        emptyText="No progress note saved."
      />

      <Section
        title="Next action"
        text={task.nextAction}
        emptyText="No next action saved."
        prominent
      >
        <Button variant="link" className="h-auto self-start p-0" onClick={edit}>
          Add a next action
        </Button>
      </Section>

      <TaskResources taskId={taskId} resources={resources} onChanged={reload} />

      <div className="flex flex-wrap gap-2">
        {task.status === 'parked' && (
          <>
            <Button onClick={() => changeStatus('resume')} disabled={pending}>
              <Icon name="play" />
              Resume task
            </Button>
            <Button variant="outline" onClick={() => changeStatus('complete')} disabled={pending}>
              <Icon name="completed" />
              Complete
            </Button>
          </>
        )}
        {task.status === 'active' && (
          <>
            <Button onClick={() => changeStatus('complete')} disabled={pending}>
              <Icon name="completed" />
              Complete
            </Button>
            <Button variant="outline" onClick={() => changeStatus('park')} disabled={pending}>
              <Icon name="pause" />
              Park
            </Button>
          </>
        )}
        {task.status === 'completed' && (
          <Button onClick={() => changeStatus('reopen')} disabled={pending}>
            <Icon name="refresh" />
            Reopen
          </Button>
        )}
        <Button variant="outline" onClick={edit}>
          <Icon name="edit" />
          Edit
        </Button>
        <Button variant="destructive" className="ml-auto" onClick={() => setDeleteOpen(true)}>
          <Icon name="delete" />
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

type MetaProps = { term: string; value: string; highlight?: boolean }

function Meta({ term, value, highlight }: MetaProps) {
  return (
    <div className="flex gap-1">
      <dt>{term}:</dt>
      <dd className={highlight ? 'text-accent-text' : 'text-foreground'}>{value}</dd>
    </div>
  )
}

type SectionProps = {
  title: string
  text: string
  emptyText: string
  // The next action is what the user acts on first, so it gets an accent edge.
  prominent?: boolean
  // Shown under the empty text to offer a way to fill the section in.
  children?: ReactNode
}

function Section({ title, text, emptyText, prominent, children }: SectionProps) {
  const empty = text.trim() === ''
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-body-strong">{title}</h2>
      <div
        className={`flex flex-col items-start gap-1 rounded-[4px] border border-card-stroke bg-card px-4 py-3 ${prominent && !empty ? 'border-l-[3px] border-l-primary' : ''}`}
      >
        {empty ? (
          <>
            <p className="text-muted-foreground">{emptyText}</p>
            {children}
          </>
        ) : (
          <p data-selectable className="whitespace-pre-wrap break-words text-pretty">
            {text}
          </p>
        )}
      </div>
    </section>
  )
}
