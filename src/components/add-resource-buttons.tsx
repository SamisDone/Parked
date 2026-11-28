import { useState } from 'react'
import { toast } from 'sonner'

import { LinkDialog } from '@/components/link-dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { errorMessage, pickFiles, pickFolder } from '@/lib/api'

type AddResourceButtonsProps = {
  onPaths: (paths: string[]) => void
  onLink: (url: string, name: string) => Promise<void>
  disabled?: boolean
}

export function AddResourceButtons({ onPaths, onLink, disabled }: AddResourceButtonsProps) {
  const [linkOpen, setLinkOpen] = useState(false)

  async function pick(choose: () => Promise<string[]>) {
    try {
      const paths = await choose()
      if (paths.length > 0) {
        onPaths(paths)
      }
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => pick(() => pickFiles(true))}
      >
        <Icon name="openFile" />
        Add files
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => pick(async () => [await pickFolder()].filter((path) => path !== null))}
      >
        <Icon name="newFolder" />
        Add folder
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => setLinkOpen(true)}
      >
        <Icon name="link" />
        Add link
      </Button>
      <LinkDialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
        title="Add a link"
        submitLabel="Add link"
        onSubmit={onLink}
      />
    </div>
  )
}
