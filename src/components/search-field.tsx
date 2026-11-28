import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { useCtrlShortcut } from '@/hooks/use-ctrl-shortcut'

type SearchFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
}

export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  useCtrlShortcut('f', () => {
    inputRef.current?.focus()
    inputRef.current?.select()
  })

  return (
    // The basis makes a narrow window wrap the controls next to the field
    // onto a new line instead of squeezing the field to nothing.
    <div className="relative max-w-80 min-w-0 flex-1 basis-48">
      <Icon
        name="search"
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground"
      />
      <Input
        ref={inputRef}
        type="search"
        aria-label={label}
        aria-keyshortcuts="Control+F"
        placeholder={`${label}...`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value !== '') {
            event.preventDefault()
            onChange('')
          }
        }}
        spellCheck={false}
        autoComplete="off"
        // The browser's own clear button would duplicate the one below.
        className="pr-15 [&::-webkit-search-cancel-button]:hidden"
      />
      {value !== '' && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute top-1/2 right-8 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <Icon name="cancel" className="text-[10px]" />
        </Button>
      )}
    </div>
  )
}
