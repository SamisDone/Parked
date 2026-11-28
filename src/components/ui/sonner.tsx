import { Toaster as Sonner, type ToasterProps } from "sonner"

import { Icon } from "@/components/ui/icon"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      icons={{
        success: <Icon name="completed" className="text-success" />,
        info: <Icon name="info" className="text-accent-text" />,
        warning: <Icon name="warning" className="text-destructive" />,
        error: <Icon name="error" className="text-destructive" />,
        loading: <Icon name="refresh" className="animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--card-stroke)",
          "--border-radius": "8px",
          "--font-size": "14px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast !font-sans !shadow-[0_8px_16px_rgb(0_0_0/0.14)] dark:!shadow-[0_8px_16px_rgb(0_0_0/0.26)]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
