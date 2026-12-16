import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BAR_PATH, createHero, CX, CY, type Hero } from './engine'
import { PURCHASES, TABS } from './sequence'
import { SiteBar } from '../site/SiteBar'
import './hero.css'

const FRAME_W = 1440
// Only the dial part of the 1440x1024 Figma frame (from the purchase rows at y=369 down) is scaled;
// the heading is laid out at its real size above it.
const STAGE_TOP = 369, STAGE_H = 1024 - STAGE_TOP
const STAGE_CONTENT_H = 1020 - STAGE_TOP // down to the ends of the meter arc and its pills
const STAGE_GAP = 16 // breathing room under the heading
const STAGE_MIN_W = 420 // keep the rows and bar (337px / 320px) clear of the screen edges

// Mirrors Figma's dashed "inside" strokes: a dash `dash` long every `dash + gap` along the circle of radius r2, `weight` deep.
function ticks(r2: number, weight: number, dash: number, gap: number, span = 90) {
  const r1 = r2 - weight, step = ((dash + gap) / r2) * (180 / Math.PI)
  const out: { a: number; x1: number; y1: number; x2: number; y2: number }[] = []
  const n = Math.floor(span / step)
  for (let k = -n; k <= n; k++) {   // centred on the top of the dial
    const a = k * step, t = (a * Math.PI) / 180, s = Math.sin(t), c = -Math.cos(t)
    out.push({ a, x1: CX + s * r1, y1: CY + c * r1, x2: CX + s * r2, y2: CY + c * r2 })
  }
  return out
}
const GRAY = ticks(1457.808 / 2, 16, 2, 16)   // Figma Ellipse 2: #E8E8E8, dash 2, gap 16, weight 16
const ORANGE = ticks(1534 / 2, 8, 2, 8)        // Figma Ellipse 4: dash 2, gap 8, weight 8

const icons = {
  cup: <path d="M2 4h9v5a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4zM11 5h1.5a2 2 0 0 1 0 4H11V8h1.5a1 1 0 0 0 0-2H11z" />,
  apple: <path d="M8.6 3.6c.2-1 .9-1.9 2-2.1.1 1.1-.6 2.1-2 2.1M8 4.6c.9 0 1.6-.6 2.8-.6 1.4 0 2.7 1 2.7 3.4 0 3-2 6.1-3.6 6.1-.8 0-1.1-.4-1.9-.4s-1.2.4-1.9.4C4.5 13.5 2.5 10.4 2.5 7.4 2.5 5 3.8 4 5.2 4c1.2 0 1.9.6 2.8.6" />,
  train: <path d="M2 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm2 0v3h8V4zm1 5.2a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8m6 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8M4 13h8l1 1.5H3z" />,
}

export function HeroGauge() {
  const wrap = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const hero = useRef<Hero>(null)
  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(true)

  // Fit the dial stage into the space under the heading, never above 1:1, pinned to the bottom.
  // When space is short, crop the empty strip under the bar before shrinking anything.
  useLayoutEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(() => {
      const h = el.clientHeight - STAGE_GAP
      const s = Math.min(1, h / STAGE_CONTENT_H, el.clientWidth / STAGE_MIN_W)
      // Tall, narrow screens (tablets in portrait) have room to spare above the dial: split it above and below
      // instead of leaving one big gap under the heading. Small leftovers stay below, as in the Figma frame.
      const spare = h - STAGE_CONTENT_H * s
      const dy = spare > 60 ? -spare / 2 : Math.max(0, STAGE_H * s - h)
      frame.current!.style.transform = `translateX(-50%) translateY(${dy}px) scale(${s})`
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const h = createHero(frame.current!, i => setStep(i), setPlaying)
    hero.current = h
    h.play()
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowRight') h.next()
      if (e.key === 'ArrowLeft') h.prev()
      if (e.key === ' ') {
        // Space always plays/pauses, even with a tab or link focused (instead of clicking it).
        e.preventDefault()
        if (!e.repeat) h.toggle()
      }
    }
    // A focused button clicks itself when space is released; the space already went to play/pause.
    const onKeyUp = (e: KeyboardEvent) => { if (e.key === ' ' && e.target instanceof HTMLElement && e.target.closest('button, a')) e.preventDefault() }
    addEventListener('keydown', onKey)
    addEventListener('keyup', onKeyUp)
    return () => { h.destroy(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKeyUp) }
  }, [])

  // Clicking a step shows it and stops autoplay there; play carries on from it.
  const pick = (i: number) => hero.current?.jump(i)
  const playBtn = (
    <button className="hero-play" aria-label={playing ? 'Pause animation (Space)' : 'Play animation (Space)'} title={playing ? 'Pause (Space)' : 'Play (Space)'}
      onClick={() => hero.current?.toggle()}>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        {playing
          ? <><rect x="2" y="1.5" width="2.75" height="9" rx="0.75" /><rect x="7.25" y="1.5" width="2.75" height="9" rx="0.75" /></>
          : <path d="M3 2.1v7.8a.8.8 0 0 0 1.2.7l6.3-3.9a.8.8 0 0 0 0-1.4L4.2 1.4A.8.8 0 0 0 3 2.1Z" />}
      </svg>
    </button>
  )
  const tab = Math.max(0, TABS.findIndex(t => step >= t.first && step <= t.last))
  const current = TABS[tab]
  const hl = useRef<HTMLDivElement>(null)
  const tabEls = useRef<(HTMLLIElement | null)[]>([])
  useLayoutEffect(() => {
    const box = hl.current, li = tabEls.current[tab]
    if (!box || !li) return
    const top = li.offsetTop, bottom = box.offsetHeight - top - li.offsetHeight
    box.style.clipPath = `inset(${top}px 4px ${bottom}px 4px round 4px)`
  }, [tab])

  return (
    <div className="hero-wrap">
      <header className="hero-head">
        <SiteBar />
        <h1 className="hero-h1">Know what’s left.<br /><span>Watch it grow.</span></h1>
        <a className="hero-store" href="#">
          <svg width="12.25" height="15" viewBox="0 0 12.2461 15" aria-hidden="true"><path fill="currentColor" d="M11.8398 5.1135C11.7528 5.181 10.2168 6.0465 10.2168 7.971C10.2168 10.197 12.1713 10.9845 12.2298 11.004C12.2208 11.052 11.9193 12.0825 11.1993 13.1325C10.5573 14.0565 9.88681 14.979 8.86681 14.979C7.84681 14.979 7.58431 14.3865 6.40681 14.3865C5.25931 14.3865 4.85131 14.9985 3.91831 14.9985C2.98531 14.9985 2.33431 14.1435 1.58581 13.0935C0.718811 11.8605 0.0183105 9.945 0.0183105 8.127C0.0183105 5.211 1.91431 3.6645 3.78031 3.6645C4.77181 3.6645 5.59831 4.3155 6.22081 4.3155C6.81331 4.3155 7.73731 3.6255 8.86531 3.6255C9.29281 3.6255 10.8288 3.6645 11.8398 5.1135ZM8.32981 2.391C8.79631 1.8375 9.12631 1.0695 9.12631 0.3015C9.12631 0.195 9.11731 0.087 9.09781 0C8.33881 0.0285 7.43581 0.5055 6.89131 1.137C6.46381 1.623 6.06481 2.391 6.06481 3.1695C6.06481 3.2865 6.08431 3.4035 6.09331 3.441C6.14131 3.45 6.21931 3.4605 6.29731 3.4605C6.97831 3.4605 7.83481 3.0045 8.32981 2.391Z" /></svg>
          Download on the App Store
        </a>
      </header>

      <div className="hero-stage" ref={wrap}>
        <div className="hero-frame" ref={frame}>
          <svg className="hero-dial" viewBox={`0 0 ${FRAME_W} 1024`} aria-hidden="true">
            <circle className="hero-disc" cx={CX} cy={CY} r={690.8} />
            <g data-h="gTicks" className="hero-gticks" strokeWidth={2}>
              {GRAY.map(t => <line key={t.a} {...t} />)}
            </g>
            <g data-h="oTicks" stroke="var(--orange)" strokeWidth={2}>
              {ORANGE.map(({ a, ...t }) => <line key={a} data-a={a} opacity={0} {...t} />)}
            </g>
            <rect data-h="needle" x={717.5} y={615} width={5} height={30.5} rx={1.5} fill="var(--orange)" opacity={0} />
          </svg>

          <div className="hero-tx">
            {PURCHASES.map(p => (
              <div className="hero-row" data-h="row" key={p.name}>
                <span className="ic"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">{icons[p.icon]}</svg></span>
                <b>{p.name}</b>
                <span>${p.amount.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="hero-pill" data-h="pill">$0</div>
          {['d1', 'd2', 'd3'].map(k => <div className="hero-dl" data-h={k} key={k}><span /></div>)}
          <div className="hero-dl" data-h="d0" style={{ opacity: 0 }}><span /></div>{/* Next day: today's marker sliding into the number */}
          <div className="hero-dl hero-num"><span data-h="num">$0</span></div>
          <div className="hero-chip" data-h="chip" />
          <div className="hero-lbl" data-h="lbl">income</div>
          <svg className="hero-bar" viewBox={`0 0 ${FRAME_W} 1024`} aria-hidden="true">
            <path d={BAR_PATH} data-h="sR" />
            <path d={BAR_PATH} data-h="sE" className="exp" />
            <path d={BAR_PATH} data-h="sS" className="sav" />
          </svg>
          <div className="hero-cats">
            <span className="cat cat-inc" data-h="catI"><b>Income</b></span>
            <span className="cat cat-exp" data-h="catE"><b>Expenses</b></span>
            <span className="cat cat-sav" data-h="catS"><b>Savings</b></span>
            <span className="cat cat-spd" data-h="catR"><b>Spendable</b></span>
          </div>
        </div>
        {/* The guide: step tabs with the active step's line beside them on wide screens, dots under the dial on phones. */}
        <nav className="hero-guide" aria-label="How Left works">
          <ol>
            {TABS.map((t, i) => (
              <li key={t.name} ref={el => { tabEls.current[i] = el }} className={i === tab ? 'on' : ''}>
                <button aria-current={i === tab ? 'step' : undefined} onClick={() => pick(t.first)}>{t.name}</button>
                <p>{t.help}</p>
              </li>
            ))}
          </ol>
          {/* The active look (gray fill, full-strength text) is a copy of the list, clipped to the active tab.
              Moving the clip slides the highlight from tab to tab. */}
          <div className="hero-guide-hl" ref={hl} aria-hidden="true">
            <ol>{TABS.map(t => <li key={t.name}><span>{t.name}</span></li>)}</ol>
          </div>
        </nav>
        <div className="hero-play-wide">{playBtn}</div>
      </div>

      <div className="hero-dots">
        <div className="dots" role="group" aria-label="Steps">
          {TABS.map((t, i) => (
            <button key={t.name} aria-label={t.name} aria-current={i === tab ? 'step' : undefined} className={i < tab ? 'done' : ''} onClick={() => pick(t.first)} />
          ))}
        </div>
        <p key={current.name}><b>{current.name}</b> {current.help}</p>
        <div className="hero-play-narrow">{playBtn}</div>
      </div>

    </div>
  )
}
