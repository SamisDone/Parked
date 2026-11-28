import type { NewResource, PathInfo, Resource, ResourceType } from '@/lib/api'

export const TYPE_LABELS: Record<ResourceType, string> = {
  file: 'File',
  folder: 'Folder',
  url: 'Link',
}

// An attachment chosen on the create or edit form that is saved together with
// the task.
export type DraftResource =
  | ({ kind: 'path' } & PathInfo)
  | { kind: 'url'; resourceType: 'url'; url: string; name: string }

export function toNewResource(draft: DraftResource): NewResource {
  return draft.kind === 'path'
    ? { kind: 'path', path: draft.path }
    : { kind: 'url', url: draft.url, name: draft.name }
}

export function locationOf(item: Resource | DraftResource): string {
  if ('kind' in item) {
    return item.kind === 'path' ? item.path : item.url
  }
  return item.path ?? item.url ?? ''
}

export function resourceCountLabel(count: number): string {
  return count === 1 ? '1 resource' : `${count.toLocaleString()} resources`
}
