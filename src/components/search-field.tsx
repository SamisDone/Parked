import { useRef } from 'react'
import { Search, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
    <div className="relative min-w-0 flex-1 basis-48">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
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
        className="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
      />
      {value !== '' && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <X />
        </Button>
      )}
    </div>
  )
}
