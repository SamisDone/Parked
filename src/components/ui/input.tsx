import * as React from "react"
import { cn } from "cn"

// WinUI TextBox: a raised field whose bottom edge turns into a 2px accent
// line while it has focus.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-[4px] border border-control-stroke border-b-control-strong bg-control px-[11px] text-sm transition-colors duration-[83ms] outline-none placeholder:text-muted-foreground hover:bg-control-hover focus-visible:border-b-primary focus-visible:bg-control-focus focus-visible:shadow-[inset_0_-1px_0_var(--primary)] disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-b-destructive aria-invalid:shadow-[inset_0_-1px_0_var(--destructive)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
