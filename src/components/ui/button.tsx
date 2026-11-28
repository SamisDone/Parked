import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// WinUI button styles: 4px corners, 14px regular text, a slightly darker
// bottom edge on raised buttons, and a focus rectangle instead of a glow.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[4px] border text-sm font-normal whitespace-nowrap transition-colors duration-[83ms] outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Accent button, for the main command on a screen.
        default:
          "border-white/[0.08] border-b-black/40 bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 active:text-primary-foreground/80 dark:border-b-black/[0.14]",
        // Standard button.
        outline:
          "border-control-stroke border-b-control-stroke-edge bg-control text-foreground hover:bg-control-hover active:bg-control-pressed active:text-muted-foreground aria-expanded:bg-control-pressed dark:border-t-control-stroke-edge dark:border-b-control-stroke",
        secondary:
          "border-control-stroke border-b-control-stroke-edge bg-control text-foreground hover:bg-control-hover active:bg-control-pressed active:text-muted-foreground aria-expanded:bg-control-pressed dark:border-t-control-stroke-edge dark:border-b-control-stroke",
        // Subtle button: no fill until hovered, like toolbar and title bar buttons.
        ghost:
          "border-transparent bg-transparent text-foreground hover:bg-subtle-hover active:bg-subtle-pressed active:text-muted-foreground aria-expanded:bg-subtle-hover",
        // A standard button whose label warns before a destructive command.
        destructive:
          "border-control-stroke border-b-control-stroke-edge bg-control text-destructive hover:bg-control-hover active:bg-control-pressed dark:border-t-control-stroke-edge dark:border-b-control-stroke",
        link: "border-transparent px-0 text-accent-text hover:underline active:opacity-70",
      },
      size: {
        default: "h-8 px-[11px]",
        xs: "h-6 px-2 text-xs",
        sm: "h-7 px-2.5",
        lg: "h-9 px-3",
        icon: "size-8",
        "icon-xs": "size-6",
        "icon-sm": "size-7",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
