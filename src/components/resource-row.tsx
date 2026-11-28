import type { ReactNode } from 'react'
import { File, Folder, Link, TriangleAlert } from 'lucide-react'

import type { ResourceType } from '@/lib/api'
import { TYPE_LABELS } from '@/lib/resources'

const ICONS = { file: File, folder: Folder, url: Link }

type ResourceRowProps = {
  resourceType: ResourceType
  name: string
  location: string
  available: boolean
  // Actions shown at the end of the row.
  children?: ReactNode
}

export function ResourceRow({
  resourceType,
  name,
  location,
  available,
  children,
}: ResourceRowProps) {
  const Icon = ICONS[resourceType]
  // A link named after its own URL would repeat itself on the second line.
  const detail =
    location === name ? TYPE_LABELS[resourceType] : `${TYPE_LABELS[resourceType]} · ${location}`

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm" title={name}>
          {name}
        </p>
        <p className="truncate text-xs text-muted-foreground" title={location}>
          {!available && (
            <span className="mr-1 inline-flex items-center gap-1 text-destructive">
              <TriangleAlert className="size-3" aria-hidden />
              Not found ·
            </span>
          )}
          {detail}
        </p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-1">{children}</div>}
    </li>
  )
}
