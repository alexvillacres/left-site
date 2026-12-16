import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { SiteBar } from '../site/SiteBar'
import '../index.css'

export function mount(current: 'privacy' | 'support', body: ReactNode) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <header className="site-head"><SiteBar current={current} /></header>
      <main className="doc">{body}</main>
      <p className="doc-copy">© {new Date().getFullYear()} Alex Villacres</p>
    </StrictMode>,
  )
}
