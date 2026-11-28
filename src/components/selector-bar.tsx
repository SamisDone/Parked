type SelectorBarProps<T extends string> = {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

// WinUI SelectorBar: text items, with a short accent line under the chosen one.
export function SelectorBar<T extends string>({
  label,
  options,
  value,
  onChange,
}: SelectorBarProps<T>) {
  return (
    <div role="group" aria-label={label} className="-ml-3 flex">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className="relative h-8 rounded-[4px] px-3 text-sm text-muted-foreground outline-none transition-colors duration-[83ms] hover:bg-subtle-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:bg-subtle-pressed aria-pressed:text-foreground aria-pressed:after:absolute aria-pressed:after:bottom-0.5 aria-pressed:after:left-1/2 aria-pressed:after:h-[3px] aria-pressed:after:w-4 aria-pressed:after:-translate-x-1/2 aria-pressed:after:rounded-full aria-pressed:after:bg-primary"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
