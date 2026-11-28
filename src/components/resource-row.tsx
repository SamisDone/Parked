import type { ReactNode } from 'react'

import { Icon, type IconName } from '@/components/ui/icon'
import type { ResourceType } from '@/lib/api'
import { TYPE_LABELS } from '@/lib/resources'

const ICONS: Record<ResourceType, IconName> = { file: 'document', folder: 'folder', url: 'link' }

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
  // A link named after its own URL would repeat itself on the second line.
  const detail =
    location === name ? TYPE_LABELS[resourceType] : `${TYPE_LABELS[resourceType]} · ${location}`

  return (
    <li className="flex min-h-14 items-center gap-4 rounded-[4px] border border-card-stroke bg-card px-4 py-2">
      <Icon
        name={ICONS[resourceType]}
        className={`size-5 text-xl ${resourceType === 'folder' ? 'text-[#c19c00] dark:text-[#ffd65c]' : 'text-muted-foreground'}`}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate" title={name}>
          {name}
        </p>
        <p className="truncate text-caption text-muted-foreground" title={location}>
          {!available && (
            <span className="mr-1 inline-flex items-center gap-1 text-destructive">
              <Icon name="warning" className="size-3 text-xs" />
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
