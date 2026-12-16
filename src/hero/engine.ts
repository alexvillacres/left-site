import { animate } from 'motion'
import { STEPS, INCOME, DAILY, fmt, type Step } from './sequence'

// Emil Kowalski's ease-in-out
export const EASE = [0.77, 0, 0.175, 1] as const
export const CX = 720, CY = 1349, STEP_DEG = 16.5
// The meter: Figma's "meter" arcs, centred at (720, 1084) with r = 179 and spanning ±66°; W is its length.
const BAR_CY = 1084, BAR_R = 179, BAR_A = (66 * Math.PI) / 180, G = 8
const W = BAR_R * BAR_A * 2
export const BAR_H = 10
export const BAR_PATH = `M ${CX - BAR_R * Math.sin(BAR_A)} ${BAR_CY - BAR_R * Math.cos(BAR_A)} A ${BAR_R} ${BAR_R} 0 0 1 ${CX + BAR_R * Math.sin(BAR_A)} ${BAR_CY - BAR_R * Math.cos(BAR_A)}`
const TRACK = 'var(--gray-200)', GREEN = 'var(--cat-spd)' // tokens from src/tokens.css

// Tick pitch in degrees (dash + gap along each ring, from HeroGauge's ticks()). The rings spin by whole ticks,
// so a ring that has settled looks exactly like it did before: the spin is free of drift and needs no wrapping.
const GRAY_PITCH = (18 / (1457.808 / 2)) * (180 / Math.PI)
const ORANGE_PITCH = (10 / (1534 / 2)) * (180 / Math.PI)
// How many gray ticks a change of `delta` dollars turns the dial: log-scaled so -$3 is a nudge and -$1,800 isn't a blur.
const grayTicks = (delta: number) => Math.sign(delta) * Math.min(12, Math.round(3 * Math.log10(1 + Math.abs(delta))))
const TURN = { ease: EASE } // ring turns: the same ease-in-out as everything else, no overshoot

// Digits use DM Sans's tabular figures; the comma keeps its normal narrow width (see .pn in hero.css).
function setMoney(el: HTMLElement, text: string) {
  if (el.dataset.v === text) return
  el.dataset.v = text
  el.replaceChildren(...text.split(',').flatMap((part, i) => {
    if (!i) return [part]
    const c = document.createElement('span'); c.className = 'pn'; c.textContent = ','
    return [c, part]
  }))
}

type Anim = { stop: () => void; pause: () => void; play: () => void; state: string; then: (f: () => void) => Promise<unknown> }

// onStep(i, dwell): step i started; dwell is how long autoplay will stay on it (ms), or 0 when it won't move on by itself.
// onPlaying(on): autoplay started or stopped (paused, or a step was picked).
export function createHero(root: HTMLElement, onStep: (i: number, dwell: number) => void, onPlaying: (on: boolean) => void = () => {}) {
  const q = <T extends Element = HTMLElement>(k: string) => root.querySelector(`[data-h="${k}"]`) as unknown as T
  const num = q('num'), chip = q('chip'), lbl = q('lbl'), pill = q('pill')
  const cats = [q('catI'), q('catE'), q('catS'), q('catR')]
  const sE = q<SVGPathElement>('sE'), sS = q<SVGPathElement>('sS'), sR = q<SVGPathElement>('sR')
  // each meter segment is a stretch [l, l + w] of the arc, drawn as a round-capped dash
  const segs = new Map([sE, sS, sR].map(el => [el, { l: 0, w: 0 }]))
  const drawSeg = (el: SVGPathElement, l: number, w: number) => {
    const cap = Math.min(BAR_H, w) / 2
    el.style.strokeWidth = String(cap * 2)
    el.style.strokeDasharray = `${Math.max(0, w - cap * 2)} ${W * 2}`
    el.style.strokeDashoffset = String(-(l + cap))
    el.style.visibility = w > 0.01 ? 'visible' : 'hidden'
    Object.assign(segs.get(el)!, { l, w })
  }
  const needle = q<SVGRectElement>('needle')
  const dials = [q('d1'), q('d2'), q('d3')], ghost = q('d0')
  const rows = [...root.querySelectorAll<HTMLElement>('[data-h="row"]')]
  const oTicks = [...root.querySelectorAll<SVGLineElement>('[data-h="oTicks"] line')]
  const gRing = q<SVGGElement>('gTicks'), oRing = q<SVGGElement>('oTicks')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  const cur = { idx: -1, num: 0, spend: 0, last: 0, dial: [0, 0, 0], dialOn: false, rows: 0, chip: '', lbl: '' }
  let speed = 1, expOrange = true, runId = 0, live: Anim[] = [], dwell = 0
  const track = (a: Anim) => (live.push(a), a)
  const stopAll = () => { live.forEach(a => { try { a.stop() } catch { /* done */ } }); live = []; timers.clear() }
  const D = (s: number, inst?: boolean) => (inst || reduced ? 0 : s / speed)

  // Timers that freeze while paused: `left` ms remain once the timer is (re)armed.
  type Timer = { left: number; t0: number; h: number; fn: () => void }
  const timers = new Set<Timer>()
  let playing = false, paused = false
  const arm = (t: Timer) => { t.t0 = performance.now(); t.h = window.setTimeout(() => { timers.delete(t); t.fn() }, t.left) }
  const after = (ms: number, fn: () => void) => { const t = { left: ms, t0: 0, h: 0, fn }; timers.add(t); if (!paused) arm(t) }
  const wait = (ms: number, id: number) =>
    new Promise<void>(r => after(ms / speed, r)).then(() => { if (id !== runId) throw new Error('cancelled') })
  const setPlaying = (on: boolean) => { if (on !== playing) { playing = on; onPlaying(on) } }

  // The orange ring shows through a fixed window around the needle (Figma: about ±24°), fading to its edges.
  // Spinning moves the dashes under that window; the window itself never grows, shrinks or moves.
  const O_HALF = 24
  const ring = { k: 0, rot: 0 } // k: how much the window is shown (0..1); rot: the dashes' rotation in degrees
  function paintOrange() {
    oRing.setAttribute('transform', `rotate(${ring.rot} ${CX} ${CY})`)
    for (const l of oTicks) {
      const a = Math.abs(+l.dataset.a! + ring.rot)
      l.setAttribute('opacity', (ring.k * Math.max(0, 1 - a / O_HALF) ** 0.8).toFixed(3))
    }
  }


  function tweenNum(to: number, dur: number, delay = 0) {
    const from = cur.num; cur.num = to
    if (!dur) { setMoney(num, fmt(to)); return }
    track(animate(from, to, { duration: dur, delay, ease: EASE, onUpdate: v => setMoney(num, fmt(v)) }))
  }

  function setChip(c: Step['chip'], dur: number) {
    const key = c ? c.join('|') : ''
    if (key === cur.chip) return
    cur.chip = key
    const apply = () => { if (c) { chip.className = `hero-chip k-${c[0]}` + (expOrange && c[0] === 'exp' ? ' orange' : ''); chip.textContent = c[1] } }
    if (!dur) { apply(); animate(chip, { opacity: c ? 1 : 0, y: 0 }, { duration: 0 }); return }
    track(animate(chip, { opacity: 0, y: -4 }, { duration: dur * 0.35, ease: EASE })).then(() => {
      apply(); if (!c) return
      track(animate(chip, { opacity: [0, 1], y: [6, 0] }, { duration: dur * 0.55, ease: EASE }))
    })
  }

  function setLbl(t: string, dur: number) {
    if (t === cur.lbl) return
    cur.lbl = t
    if (!dur) { lbl.textContent = t; lbl.style.opacity = '1'; return }
    track(animate(lbl, { opacity: 0 }, { duration: dur * 0.3, ease: EASE })).then(() => {
      lbl.textContent = t
      track(animate(lbl, { opacity: 1 }, { duration: dur * 0.5, ease: EASE }))
    })
  }

  // Category pills under the meter. New pills just fade in; a leaving pill fades out where it stands;
  // pills that stay glide to their new spot as the row re-centres.
  function setCats(want: boolean[], dur: number) {
    const before = new Map(cats.map(el => [el, el.offsetLeft]))
    const was = cats.map(el => el.classList.contains('on'))
    cats.forEach((el, i) => {
      if (want[i] === was[i]) return
      if (want[i]) { el.classList.add('on'); el.style.position = ''; return }
      if (!dur) { el.classList.remove('on'); el.style.position = ''; return }
      // pull the leaving pill out of the row (so the others can re-centre) and fade it where it was
      Object.assign(el.style, { position: 'absolute', left: `${before.get(el)}px`, top: '0' })
      track(animate(el, { opacity: 0 }, { duration: dur * 0.4, ease: EASE })).then(() => { if (el.style.position === 'absolute') { el.classList.remove('on'); el.style.position = '' } })
    })
    cats.forEach((el, i) => {
      if (!want[i]) { if (!dur) animate(el, { opacity: 0, x: 0 }, { duration: 0 }); return }
      if (!dur) { animate(el, { opacity: 1, x: 0 }, { duration: 0 }); return }
      if (!was[i]) track(animate(el, { opacity: [0, 1], x: 0 }, { duration: dur * 0.6, delay: dur * 0.25, ease: EASE }))
      else { const dx = before.get(el)! - el.offsetLeft; if (dx) track(animate(el, { x: [dx, 0] }, { duration: dur * 0.8, ease: EASE })) }
    })
  }

  function setBar(st: Step, dur: number) {
    const [e, s] = st.bar
    const n = 1 + +(e > 0) + +(s > 0), avail = W - G * (n - 1)
    const we = (e / INCOME) * avail, ws = (s / INCOME) * avail
    const ls = we + (e > 0 ? G : 0), lr = ls + ws + (s > 0 ? G : 0)
    sE.classList.toggle('orange', expOrange)
    sR.style.transition = `stroke ${dur}s cubic-bezier(${EASE.join(',')})`
    sR.style.stroke = st.green ? GREEN : TRACK
    // the category pills under the meter appear as each part is set aside
    setCats([e === 0, e > 0, s > 0, st.green], dur)
    const to: [SVGPathElement, number, number][] = [[sE, 0, we], [sS, ls, ws], [sR, lr, W - lr]]
    const from = to.map(([el]) => ({ ...segs.get(el)! }))
    const step = (t: number) => to.forEach(([el, l, w], i) => drawSeg(el, from[i].l + (l - from[i].l) * t, from[i].w + (w - from[i].w) * t))
    if (!dur) { step(1); return }
    track(animate(0, 1, { duration: dur, ease: EASE, onUpdate: step }))
  }

  function setDial(on: boolean, base: number, dur: number, spin: boolean) {
    dials.forEach((d, i) => {
      const k = i + 1, span = d.firstElementChild as HTMLElement, val = base + DAILY * k, from = cur.dial[i]
      cur.dial[i] = val
      if (!dur) { animate(d, { rotate: on ? STEP_DEG * k : 0, opacity: on ? 1 : 0 }, { duration: 0 }); setMoney(span, fmt(val)); return }
      if (spin) {
        // the next-day markers fade in where they sit, one after another
        setMoney(span, fmt(val))
        animate(d, { rotate: STEP_DEG * k }, { duration: 0 })
        track(animate(d, { opacity: [0, 1] }, { duration: dur * 0.45, delay: dur * (0.2 + 0.18 * (k - 1)), ease: EASE }))
      } else if (on) {
        // after each purchase the markers count down after the main number, one after another
        track(animate(from, val, { duration: dur, delay: dur * 0.15 * k, ease: EASE, onUpdate: v => setMoney(span, fmt(v)) }))
      } else track(animate(d, { opacity: 0 }, { duration: dur * 0.4 }))
    })
    cur.dialOn = on
  }

  // Next day: the gray ring and the markers turn one day to the left. Today's marker slides into the
  // main number and fades as the number counts up to it; a new marker fades in at the far end.
  function rollDay(base: number, dur: number) {
    const ticks = Math.round(STEP_DEG / GRAY_PITCH), duration = dur * 0.9
    dials.forEach((d, i) => {
      const k = i + 1, val = base + DAILY * k
      cur.dial[i] = val; setMoney(d.firstElementChild as HTMLElement, fmt(val))
      if (!dur) { animate(d, { rotate: STEP_DEG * k, opacity: 1 }, { duration: 0 }); return }
      track(animate(d, { rotate: [STEP_DEG * (k + 1), STEP_DEG * k] }, { ...TURN, duration }))
      if (k === dials.length) track(animate(d, { opacity: [0, 1] }, { duration: dur * 0.5, delay: dur * 0.35, ease: EASE }))
    })
    cur.dialOn = true
    if (!dur) return
    track(animate(ticks * GRAY_PITCH, 0, { ...TURN, duration, onUpdate: v => gRing.setAttribute('transform', `rotate(${v} ${CX} ${CY})`) }))
    setMoney(ghost.firstElementChild as HTMLElement, fmt(base))
    track(animate(ghost, { rotate: [STEP_DEG, 0] }, { ...TURN, duration }))
    track(animate(ghost, { opacity: [1, 0] }, { duration: duration * 0.7, ease: EASE }))
  }

  // the pill above the needle shows the latest purchase
  function setSpend(sp: number, nRows: number, dur: number) {
    const from = cur.spend, on = sp > 0, last = Math.max(0, sp - from) || (on ? cur.last : 0), lastFrom = cur.last
    cur.spend = sp; cur.last = last
    if (!dur) {
      ring.k = on ? 1 : 0; paintOrange(); setMoney(pill, '-' + fmt(last))
      animate(pill, { opacity: on ? 1 : 0, y: 0 }, { duration: 0 })
      needle.setAttribute('opacity', on ? '1' : '0')
    } else {
      if (on !== from > 0) track(animate(ring.k, on ? 1 : 0, { duration: dur * 0.6, ease: EASE, onUpdate: v => { ring.k = v; paintOrange() } }))
      track(animate(lastFrom, last, { duration: dur, ease: EASE, onUpdate: v => setMoney(pill, '-' + fmt(v)) }))
      if (on && !from) {
        track(animate(pill, { opacity: 1, y: [6, 0] }, { duration: dur * 0.6, ease: EASE }))
        track(animate(needle, { opacity: [0, 1] }, { duration: dur * 0.5 }))
      }
      if (!on && from) {
        track(animate(pill, { opacity: 0 }, { duration: dur * 0.4 }))
        track(animate(needle, { opacity: 0 }, { duration: dur * 0.4 }))
      }
    }
    rows.forEach((el, i) => {
      const show = i < nRows, was = i < cur.rows
      if (!dur) { animate(el, { opacity: show ? 1 : 0, y: 0, scale: 1 }, { duration: 0 }); return }
      if (show && !was) track(animate(el, { opacity: [0, 1], y: [-10, 0], scale: [0.97, 1] }, { duration: dur * 0.7, ease: EASE }))
      if (!show && was) track(animate(el, { opacity: 0 }, { duration: dur * 0.4 }))
    })
    cur.rows = nRows
  }

  // Turn a tick ring from `deg` back to rest by whole ticks, so the start offset is invisible.
  // The next-day markers stay put: offsetting them the same way made them visibly jump.
  function spin(ring: SVGGElement, deg: number, dur: number) {
    if (!dur || !deg) return
    const duration = dur * 0.9
    track(animate(deg, 0, { ...TURN, duration, onUpdate: v => ring.setAttribute('transform', `rotate(${v} ${CX} ${CY})`) }))
  }

  function go(i: number, inst?: boolean) {
    const st = STEPS[i], prev = cur.idx
    cur.idx = i; onStep(i, inst ? 0 : dwell / speed); dwell = 0
    if (i === 0) { spin(gRing, -grayTicks(INCOME - cur.num) * GRAY_PITCH, D(1.2, inst)); tweenNum(INCOME, D(1.2, inst)); setBar(st, D(1.2, inst)); return }
    const isDiv = !!st.dial && !STEPS[prev]?.dial // the ÷ step: first step with the dial out
    const dur = D(isDiv || st.next ? 1.6 : 0.9, inst)
    // the gray ring turns by the change in the main number; the markers ride along once they're out
    const dNum = st.num - cur.num, dSpend = (st.spend ?? 0) - cur.spend
    if (!st.next) spin(gRing, -grayTicks(dNum) * GRAY_PITCH, dur)
    // the orange ring turns one tick per dollar of each purchase (max 40), the opposite way to the gray ring:
    // spending goes up while what's left goes down
    if (dSpend > 0 && dur) {
      const deg = Math.min(40, Math.round(dSpend)) * ORANGE_PITCH
      track(animate(-deg, 0, { ...TURN, duration: dur * 0.9, onUpdate: v => { ring.rot = v; paintOrange() } }))
    }
    tweenNum(st.num, dur, (isDiv || st.next) && dur ? dur * 0.05 : 0)
    setChip(st.chip, dur ? 0.7 / speed : 0)
    setLbl(st.label, dur ? 0.7 / speed : 0)
    setBar(st, dur)
    // once the number lands: swap the caption, and fade in the green segment if this step brings it
    if (st.land) {
      const { chip: c, green = st.green } = st.land
      const landNow = () => { setChip(c, dur ? 0.7 / speed : 0); if (green !== st.green) setBar({ ...st, green }, dur ? 0.9 / speed : 0) }
      if (!dur) landNow()
      else { const id = runId; after(dur * 1000 * 0.9, () => { if (id === runId && cur.idx === i) landNow() }) }
    }
    if (st.next) rollDay(st.num, dur)
    else if (st.dial) setDial(true, st.num, dur, !!dur && isDiv)
    else if (cur.dialOn || inst) setDial(false, st.num, dur, false)
    setSpend(st.spend ?? 0, st.rows ?? 0, dur)
  }

  // Animate back to the opening state: number to $0, dial and markers away, meter empty, caption 'income'.
  function rewind(dur: number) {
    spin(gRing, grayTicks(INCOME) * GRAY_PITCH, dur) // the income turn, played backwards
    tweenNum(0, dur)
    setChip(null, dur ? 0.7 / speed : 0)
    setLbl('income', dur ? 0.7 / speed : 0)
    setDial(false, 0, dur, false)
    setSpend(0, 0, dur)
    setBar({ ...STEPS[0], bar: [0, 0], green: false }, dur)
  }

  function reset() {
    stopAll()
    gRing.removeAttribute('transform'); ring.rot = 0
    animate(ghost, { opacity: 0, rotate: 0 }, { duration: 0 })
    Object.assign(cur, { idx: -1, num: 0, chip: 'x', lbl: '' })
    setMoney(num, '$0')
    setChip(null, 0); setLbl('income', 0); setDial(false, 0, 0, false); setSpend(0, 0, 0)
    for (const el of [sE, sS, sR]) drawSeg(el, 0, 0)
    sR.style.transition = 'none'
    sR.style.stroke = TRACK
  }

  // Autoplay from the top, or (from) carry on after the step that's showing: hold it, then move on.
  async function play(from?: number) {
    const id = ++runId
    unfreeze(); setPlaying(true)
    let i = from ?? 0
    try {
      if (from == null) { reset(); await wait(400, id) }
      else { await wait(STEPS[from].hold, id); i++ }
      for (; i < STEPS.length; i++) {
        const ms = STEPS[i].hold
        dwell = ms; go(i); await wait(ms, id)
      }
      // wind everything back to the start (the dial turns back as the number counts down), then loop
      rewind(D(1.4)); await wait(1800, id)
      play()
    } catch { /* cancelled */ }
  }

  function jump(i: number) {
    runId++; unfreeze(); setPlaying(false); reset()
    for (let k = 0; k < i; k++) go(k, true)
    go(i)
  }

  // Pause freezes everything mid-motion (tweens and timers); resume picks up exactly where it stopped.
  function freeze() {
    if (paused) return
    paused = true
    live = live.filter(a => a.state !== 'finished')
    live.forEach(a => { if (a.state === 'running') a.pause() })
    timers.forEach(t => { clearTimeout(t.h); t.left -= performance.now() - t.t0 })
  }
  function unfreeze() {
    if (!paused) return
    paused = false
    live.forEach(a => { if (a.state === 'paused') a.play() })
    timers.forEach(arm)
  }
  function toggle() {
    if (playing) { freeze(); setPlaying(false) }
    else if (paused) { unfreeze(); setPlaying(true) } // resume the frozen autoplay
    else play(cur.idx < 0 ? undefined : cur.idx)   // a picked step: carry on from it
  }

  paintOrange()
  return {
    play: () => play(), jump, toggle,
    next: () => jump(Math.min(STEPS.length - 1, cur.idx + 1)),
    prev: () => jump(Math.max(0, cur.idx - 1)),
    setSpeed: (s: number) => { speed = s },
    setExpOrange: (v: boolean) => {
      expOrange = v
      sE.classList.toggle('orange', v)
      chip.classList.toggle('orange', v && chip.classList.contains('k-exp'))
    },
    destroy: () => { runId++; stopAll() },
  }
}
export type Hero = ReturnType<typeof createHero>
