import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-[4px] py-[5px] border border-control-stroke border-b-control-strong bg-control px-[11px] text-sm transition-colors duration-[83ms] outline-none placeholder:text-muted-foreground hover:bg-control-hover focus-visible:border-b-primary focus-visible:bg-control-focus focus-visible:shadow-[inset_0_-1px_0_var(--primary)] disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-b-destructive aria-invalid:shadow-[inset_0_-1px_0_var(--destructive)]",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
