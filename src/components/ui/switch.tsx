import * as React from "react"
import { cn } from "cn"
import { Switch as SwitchPrimitive } from "radix-ui"

// WinUI ToggleSwitch: an outlined track when off, an accent track when on,
// and a thumb that grows slightly under the pointer.
function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer group/switch relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors duration-[83ms] outline-none after:absolute after:-inset-x-2 after:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=unchecked]:border-control-strong data-[state=unchecked]:bg-subtle-pressed data-[state=unchecked]:hover:bg-subtle-hover data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:hover:bg-primary/90 data-disabled:cursor-not-allowed data-disabled:opacity-40",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-3 rounded-full transition-[translate,width,height] duration-[167ms] ease-out group-hover/switch:size-3.5 group-active/switch:w-4 data-[state=unchecked]:translate-x-[3px] data-[state=unchecked]:bg-muted-foreground data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-primary-foreground group-hover/switch:data-[state=unchecked]:translate-x-[2px] group-hover/switch:data-[state=checked]:translate-x-[21px] group-active/switch:data-[state=checked]:translate-x-[19px]"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
