import logo from '../assets/left-logo.svg'
import './site.css'

// The top of every page: the logo (always a way back home) and the muted Privacy / Support links.
export function SiteBar({ current }: { current?: 'privacy' | 'support' }) {
  return (
    <>
      <a className="site-logo" href="/" aria-label="Left home"><img src={logo} width="24" height="24" alt="" /></a>
      <nav className="site-nav" aria-label="Left">
        <a href="/privacy/" aria-current={current === 'privacy' ? 'page' : undefined}>Privacy</a>
        <a href="/support/" aria-current={current === 'support' ? 'page' : undefined}>Support</a>
      </nav>
    </>
  )
}
