import { Button } from '@/components/ui/button'

type LoadErrorProps = {
  message: string
  onRetry: () => void
  onBack?: () => void
}

export function LoadError({ message, onRetry, onBack }: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <p className="max-w-sm text-sm text-pretty">{message}</p>
      <div className="flex gap-2">
        {onBack && (
          <Button variant="outline" onClick={onBack}>
            Go back
          </Button>
        )}
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </div>
  )
}
