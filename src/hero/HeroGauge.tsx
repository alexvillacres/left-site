import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BAR_PATH, createHero, CX, CY, type Hero } from './engine'
import { PURCHASES, STEPS } from './sequence'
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

export function HeroGauge({ controls = import.meta.env.DEV }: { controls?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const hero = useRef<Hero>(null)
  const [step, setStep] = useState(-1)
  const [slow, setSlow] = useState(false)

  // Fit the dial stage into the space under the heading, never above 1:1, pinned to the bottom.
  // When space is short, crop the empty strip under the bar before shrinking anything.
  useLayoutEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(() => {
      const h = el.clientHeight - STAGE_GAP
      const s = Math.min(1, h / STAGE_CONTENT_H, el.clientWidth / STAGE_MIN_W)
      const dy = Math.max(0, STAGE_H * s - h)
      frame.current!.style.transform = `translateX(-50%) translateY(${dy}px) scale(${s})`
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const h = createHero(frame.current!, setStep)
    hero.current = h
    h.play()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') h.next()
      if (e.key === 'ArrowLeft') h.prev()
    }
    if (controls) addEventListener('keydown', onKey)
    return () => { h.destroy(); removeEventListener('keydown', onKey) }
  }, [controls])

  return (
    <div className="hero-wrap">
      <header className="hero-head">
        <svg className="hero-logo" width="21" height="21" viewBox="0 0 21 21" aria-label="Left">
          <rect width="21" height="21" rx="3" fill="#111" />
          <rect x="3" y="3" width="10" height="7" rx="1" fill="#fff" />
        </svg>
        <h1 className="hero-h1">Know what’s left.</h1>
        <p className="hero-sub">One number for today, so checking your budget feels as normal as checking email.</p>
      </header>

      <div className="hero-stage" ref={wrap}>
        <div className="hero-frame" ref={frame}>
          <svg className="hero-dial" viewBox={`0 0 ${FRAME_W} 1024`} aria-hidden="true">
            <circle cx={CX} cy={CY} r={690.8} fill="#f8f8f8" />
            <g data-h="gTicks" stroke="#e8e8e8" strokeWidth={2}>
              {GRAY.map(t => <line key={t.a} {...t} />)}
            </g>
            <g data-h="oTicks" stroke="var(--left-orange)" strokeWidth={2}>
              {ORANGE.map(({ a, ...t }) => <line key={a} data-a={a} opacity={0} {...t} />)}
            </g>
            <rect data-h="needle" x={717.5} y={615} width={5} height={30.5} rx={1.5} fill="var(--left-orange)" opacity={0} />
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
      </div>

      {controls && (
        <div className="hero-ctl" aria-label="Animation controls (dev only)">
          <button onClick={() => hero.current?.play()}>Replay</button>
          <div className="hero-steps" role="group" aria-label="Jump to step">
            {STEPS.map((s, i) => (
              <button key={s.name} aria-pressed={i === step} onClick={() => hero.current?.jump(i)}>{s.name}</button>
            ))}
          </div>
          <button aria-pressed={slow} onClick={() => { hero.current?.setSpeed(slow ? 1 : 0.5); setSlow(!slow) }}>0.5×</button>
        </div>
      )}
    </div>
  )
}
