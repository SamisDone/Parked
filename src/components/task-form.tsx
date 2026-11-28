import { useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'

import { AddResourceButtons } from '@/components/add-resource-buttons'
import { DropOverlay } from '@/components/drop-overlay'
import { ResourceRow } from '@/components/resource-row'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCtrlShortcut } from '@/hooks/use-ctrl-shortcut'
import { useFileDrop } from '@/hooks/use-file-drop'
import {
  checkUrl,
  describePaths,
  errorMessage,
  type Resource,
  type ResourceChanges,
  type TaskInput,
} from '@/lib/api'
import { locationOf, toNewResource, type DraftResource } from '@/lib/resources'
import {
  characterCount,
  hasChanges,
  NEXT_ACTION_MAX_CHARS,
  normalizeTaskInput,
  PROGRESS_NOTE_MAX_CHARS,
  TITLE_MAX_CHARS,
  validateTaskInput,
  type TaskInputErrors,
} from '@/lib/tasks'

type TaskFormProps = {
  heading: string
  submitLabel: string
  initial: TaskInput
  initialResources: Resource[]
  onSubmit: (input: TaskInput, changes: ResourceChanges) => Promise<void>
  onCancel: () => void
}

export function TaskForm({
  heading,
  submitLabel,
  initial,
  initialResources,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const resourcesHeadingId = useId()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<TaskInputErrors>({})
  const [saving, setSaving] = useState(false)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)
  const [kept, setKept] = useState(initialResources)
  const [added, setAdded] = useState<DraftResource[]>([])
  const dragging = useFileDrop(addPaths)
  const formRef = useRef<HTMLFormElement>(null)
  useCtrlShortcut('s', () => {
    if (!saving) {
      formRef.current?.requestSubmit()
    }
  })

  const resourcesChanged = added.length > 0 || kept.length !== initialResources.length

  // Exact matches are enough here; when the task is saved the backend also
  // skips paths that differ only in case or slashes.
  function attachedLocations() {
    return new Set([...kept, ...added].map(locationOf))
  }

  async function addPaths(paths: string[]) {
    const known = attachedLocations()
    const fresh = [...new Set(paths)].filter((path) => !known.has(path))
    if (fresh.length === 0) {
      toast.info(paths.length === 1 ? 'Already attached' : 'All of these are already attached')
      return
    }
    try {
      const described = await describePaths(fresh)
      setAdded((current) => [
        ...current,
        ...described.map((info) => ({ kind: 'path' as const, ...info })),
      ])
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function addLink(rawUrl: string, rawName: string) {
    const url = await checkUrl(rawUrl)
    if (attachedLocations().has(url)) {
      throw new Error('This link is already attached to the task.')
    }
    const name = rawName.trim() || url
    setAdded((current) => [...current, { kind: 'url', resourceType: 'url', url, name }])
  }

  function change(field: keyof TaskInput) {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found = validateTaskInput(values)
    setErrors(found)
    if (Object.values(found).some(Boolean)) {
      return
    }

    setSaving(true)
    try {
      await onSubmit(normalizeTaskInput(values), {
        add: added.map(toNewResource),
        remove: initialResources
          .filter((resource) => !kept.includes(resource))
          .map((resource) => resource.id),
      })
    } catch (error) {
      // The form stays mounted with everything the user typed, so nothing is lost.
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  function cancel() {
    if (hasChanges(initial, values) || resourcesChanged) {
      setConfirmingDiscard(true)
    } else {
      onCancel()
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      className="mx-auto flex w-full max-w-180 flex-col gap-6 px-5 pt-7 pb-9 sm:px-9"
    >
      <h1 className="text-title">{heading}</h1>
      <DropOverlay visible={dragging} />

      <Field
        label="Task title"
        value={values.title.trim()}
        max={TITLE_MAX_CHARS}
        error={errors.title}
      >
        {(props) => <Input {...props} value={values.title} onChange={change('title')} autoFocus />}
      </Field>

      <Field
        label="Where did you stop?"
        value={values.progressNote}
        max={PROGRESS_NOTE_MAX_CHARS}
        error={errors.progressNote}
      >
        {(props) => (
          <Textarea
            {...props}
            value={values.progressNote}
            onChange={change('progressNote')}
            className="min-h-24"
          />
        )}
      </Field>

      <Field
        label="What's next?"
        value={values.nextAction}
        max={NEXT_ACTION_MAX_CHARS}
        error={errors.nextAction}
      >
        {(props) => (
          <Textarea
            {...props}
            value={values.nextAction}
            onChange={change('nextAction')}
            className="min-h-20"
          />
        )}
      </Field>

      <section className="flex flex-col gap-2" aria-labelledby={resourcesHeadingId}>
        <h2 id={resourcesHeadingId} className="text-sm">
          Resources
        </h2>
        {(kept.length > 0 || added.length > 0) && (
          <ul className="flex flex-col gap-1">
            {kept.map((resource) => (
              <ResourceRow
                key={resource.id}
                resourceType={resource.resourceType}
                name={resource.name}
                location={locationOf(resource)}
                available={resource.available}
              >
                <RemoveButton
                  name={resource.name}
                  onClick={() => setKept((current) => current.filter((item) => item !== resource))}
                />
              </ResourceRow>
            ))}
            {added.map((draft) => (
              <ResourceRow
                key={locationOf(draft)}
                resourceType={draft.resourceType}
                name={draft.name}
                location={locationOf(draft)}
                available
              >
                <RemoveButton
                  name={draft.name}
                  onClick={() => setAdded((current) => current.filter((item) => item !== draft))}
                />
              </ResourceRow>
            ))}
          </ul>
        )}
        <AddResourceButtons onPaths={addPaths} onLink={addLink} disabled={saving} />
        <p className="text-caption text-muted-foreground">
          You can also drop files and folders onto this window. Parked remembers where they are and
          never copies, moves or changes them.
        </p>
      </section>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={cancel} disabled={saving}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={saving}
          aria-keyshortcuts="Control+S"
        >
          {submitLabel}
        </Button>
      </div>

      <AlertDialog open={confirmingDiscard} onOpenChange={setConfirmingDiscard}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>What you typed will not be saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onCancel}>
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}

function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Remove ${name}`}
      onClick={onClick}
    >
      <Icon name="cancel" className="text-xs" />
    </Button>
  )
}

type FieldControlProps = {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

type FieldProps = {
  label: string
  value: string
  max: number
  error: string | undefined
  children: (props: FieldControlProps) => ReactNode
}

// The counter only appears near the limit so it stays out of the way for
// the usual short checkpoint.
function Field({ label, value, max, error, children }: FieldProps) {
  const id = useId()
  const count = characterCount(value)
  const showCount = count > max * 0.9
  const over = count > max
  const describedBy = [error && `${id}-error`, showCount && `${id}-count`].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': Boolean(error) || over,
        'aria-describedby': describedBy || undefined,
      })}
      {(error || showCount) && (
        <div className="flex gap-4 text-caption">
          {error && (
            <p id={`${id}-error`} className="text-destructive">
              {error}
            </p>
          )}
          {showCount && (
            <p
              id={`${id}-count`}
              className={`ml-auto tabular-nums ${over ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {count.toLocaleString()} / {max.toLocaleString()}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
