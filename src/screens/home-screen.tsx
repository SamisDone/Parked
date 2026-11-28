import { SquareParking } from 'lucide-react'

export function HomeScreen() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <SquareParking className="size-10 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      <h1 className="text-lg font-semibold">Nothing parked yet.</h1>
      <p className="max-w-sm text-sm text-muted-foreground text-pretty">
        Save where you stopped working so you can pick it back up later.
      </p>
    </section>
  )
}
