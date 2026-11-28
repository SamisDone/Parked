import { useState } from 'react'
import { Ellipsis, ExternalLink, FolderOpen, Pencil, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { AddResourceButtons } from '@/components/add-resource-buttons'
import { DropOverlay } from '@/components/drop-overlay'
import { LinkDialog } from '@/components/link-dialog'
import { ResourceRow } from '@/components/resource-row'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useFileDrop } from '@/hooks/use-file-drop'
import {
  addResources,
  errorMessage,
  openResource,
  pickFiles,
  pickFolder,
  relinkResource,
  removeResource,
  revealResource,
  updateLink,
  type Resource,
} from '@/lib/api'
import { locationOf } from '@/lib/resources'

type TaskResourcesProps = {
  taskId: string
  resources: Resource[]
  onChanged: () => void
}

export function TaskResources({ taskId, resources, onChanged }: TaskResourcesProps) {
  const [editingLink, setEditingLink] = useState<Resource | null>(null)
  const dragging = useFileDrop(addPaths)

  async function addPaths(paths: string[]) {
    try {
      const added = await addResources(
        taskId,
        paths.map((path) => ({ kind: 'path', path })),
      )
      if (added.length === 0) {
        toast.info(paths.length === 1 ? 'Already attached' : 'All of these are already attached')
        return
      }
      toast.success(added.length === 1 ? 'Resource attached' : `${added.length} resources attached`)
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function addLink(url: string, name: string) {
    const added = await addResources(taskId, [{ kind: 'url', url, name }])
    if (added.length === 0) {
      throw new Error('This link is already attached to the task.')
    }
    toast.success('Link attached')
    onChanged()
  }

  async function saveLink(url: string, name: string) {
    if (!editingLink) {
      return
    }
    await updateLink(editingLink.id, url, name)
    toast.success('Link updated')
    onChanged()
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">Resources</h2>
      {resources.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No resources attached. Drop files or folders here, or add them below.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {resources.map((resource) => (
            <ResourceRow
              key={resource.id}
              resourceType={resource.resourceType}
              name={resource.name}
              location={locationOf(resource)}
              available={resource.available}
            >
              <ResourceActions
                resource={resource}
                onEditLink={() => setEditingLink(resource)}
                onChanged={onChanged}
              />
            </ResourceRow>
          ))}
        </ul>
      )}
      <AddResourceButtons onPaths={addPaths} onLink={addLink} />
      <DropOverlay visible={dragging} />
      <LinkDialog
        open={editingLink !== null}
        onOpenChange={(open) => {
          if (!open) setEditingLink(null)
        }}
        title="Edit link"
        submitLabel="Save link"
        initialUrl={editingLink?.url ?? ''}
        // A link without its own name is stored under its URL; editing should
        // not present that as a name the user typed.
        initialName={editingLink && editingLink.name !== editingLink.url ? editingLink.name : ''}
        onSubmit={saveLink}
      />
    </section>
  )
}

type ResourceActionsProps = {
  resource: Resource
  onEditLink: () => void
  onChanged: () => void
}

function ResourceActions({ resource, onEditLink, onChanged }: ResourceActionsProps) {
  const isPath = resource.resourceType !== 'url'
  const missing = !resource.available

  async function open() {
    try {
      await openResource(resource.id)
    } catch (error) {
      toast.error(errorMessage(error))
      // The item may have gone missing since the list loaded; refreshing
      // shows the not-found state and the option to locate it.
      onChanged()
    }
  }

  async function reveal() {
    try {
      await revealResource(resource.id)
    } catch (error) {
      toast.error(errorMessage(error))
      onChanged()
    }
  }

  async function locate() {
    try {
      const [path] =
        resource.resourceType === 'folder'
          ? [await pickFolder()].filter((picked) => picked !== null)
          : await pickFiles(false)
      if (path === undefined) {
        return
      }
      await relinkResource(resource.id, path)
      toast.success('Location updated')
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function remove() {
    try {
      await removeResource(resource.id)
      toast.success('Resource removed')
      onChanged()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <>
      {missing ? (
        <Button variant="outline" size="sm" onClick={locate}>
          Locate
        </Button>
      ) : (
        <Button variant="ghost" size="sm" onClick={open} aria-label={`Open ${resource.name}`}>
          Open
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${resource.name}`}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={open}>
            <ExternalLink />
            Open
          </DropdownMenuItem>
          {isPath && !missing && (
            <DropdownMenuItem onSelect={reveal}>
              <FolderOpen />
              Show in File Explorer
            </DropdownMenuItem>
          )}
          {isPath && (
            <DropdownMenuItem onSelect={locate}>
              <Search />
              {resource.resourceType === 'folder' ? 'Choose another folder' : 'Choose another file'}
            </DropdownMenuItem>
          )}
          {!isPath && (
            <DropdownMenuItem onSelect={onEditLink}>
              <Pencil />
              Edit link
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onSelect={remove}>
            <Trash2 />
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
