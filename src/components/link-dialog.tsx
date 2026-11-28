import { useId, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { errorMessage } from '@/lib/api'

type LinkDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  submitLabel: string
  initialUrl?: string
  initialName?: string
  // Rejects with a user-facing message to keep the dialog open and show it.
  onSubmit: (url: string, name: string) => Promise<void>
}

export function LinkDialog({ open, onOpenChange, title, ...formProps }: LinkDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            The link opens in your browser. Parked does not load the page itself.
          </DialogDescription>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts from the
            initial values instead of what was typed last time. */}
        <LinkForm {...formProps} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

type LinkFormProps = Omit<LinkDialogProps, 'open' | 'onOpenChange' | 'title'> & {
  onDone: () => void
}

function LinkForm({
  submitLabel,
  initialUrl = '',
  initialName = '',
  onSubmit,
  onDone,
}: LinkFormProps) {
  const id = useId()
  const [url, setUrl] = useState(initialUrl)
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    // React bubbles events through portals, so without this the task form
    // around the dialog would treat Enter here as saving the whole task.
    event.stopPropagation()
    if (url.trim() === '') {
      setError('Enter a link.')
      return
    }
    setSaving(true)
    try {
      await onSubmit(url, name)
      onDone()
    } catch (caught) {
      setError(errorMessage(caught))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-url`}>Link</Label>
        <Input
          id={`${id}-url`}
          value={url}
          onChange={(event) => {
            setUrl(event.target.value)
            setError(null)
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
        {error && (
          <p id={`${id}-error`} className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`}>Name (optional)</Label>
        <Input id={`${id}-name`} value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}
