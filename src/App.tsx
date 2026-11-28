import { HomeScreen } from '@/screens/home-screen'

function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 shrink-0 items-center border-b px-6">
        <span className="text-base font-semibold tracking-tight">Parked</span>
      </header>
      <main className="flex flex-1 flex-col">
        <HomeScreen />
      </main>
    </div>
  )
}

export default App
