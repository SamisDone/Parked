import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Applies the saved theme before the first render.
import './store/theme'
import App from './App.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('index.html is missing the #root element')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
