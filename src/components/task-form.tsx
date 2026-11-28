import { useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'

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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { errorMessage, type TaskInput } from '@/lib/api'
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
  onSubmit: (input: TaskInput) => Promise<void>
  onCancel: () => void
}

export function TaskForm({ heading, submitLabel, initial, onSubmit, onCancel }: TaskFormProps) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<TaskInputErrors>({})
  const [saving, setSaving] = useState(false)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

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
      await onSubmit(normalizeTaskInput(values))
    } catch (error) {
      // The form stays mounted with everything the user typed, so nothing is lost.
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  function cancel() {
    if (hasChanges(initial, values)) {
      setConfirmingDiscard(true)
    } else {
      onCancel()
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 sm:p-6"
    >
      <h1 className="text-lg font-semibold">{heading}</h1>

      <Field label="Task title" value={values.title.trim()} max={TITLE_MAX_CHARS} error={errors.title}>
        {(props) => (
          <Input {...props} value={values.title} onChange={change('title')} autoFocus />
        )}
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

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={cancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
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
        <div className="flex gap-4 text-xs">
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
