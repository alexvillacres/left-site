import { animate } from 'motion'

// DM Sans has no tabular figures (no `tnum` feature), so every digit sits in a fixed-width cell.
// Number changes "roll": each changed character slides down and fades out while its replacement
// drops in from above and fades in, staggered left to right. Strings are aligned on the right.

type Anim = ReturnType<typeof animate>
// Movement and fade are timed separately. On the steep ease-in-out the fade sat near full opacity and
// then dropped in ~0.1s, so it read as a pop. Opacity now runs linearly across the whole move.
const OUT_EASE = [0.55, 0, 1, 0.45] as const // leaving digits accelerate away
const IN_EASE = [0, 0.55, 0.45, 1] as const  // arriving digits settle in
const OUT = 0.38, IN = 0.48, OVERLAP = 0.16, STAGGER = 0.06 // seconds at normal speed

const cell = (c: string) => {
  const s = document.createElement('span')
  s.className = /\d/.test(c) ? 'rl rl-d' : 'rl'
  s.textContent = c
  return s
}

export function setRoll(el: HTMLElement, text: string) {
  el.dataset.v = text
  el.replaceChildren(...[...text].map(cell))
}

export function roll(el: HTMLElement, text: string, dur: number, delay = 0): Anim[] {
  const prev = el.dataset.v ?? el.textContent ?? ''
  if (prev === text) return []
  if (!dur) { setRoll(el, text); return [] }
  el.dataset.v = text
  const n = Math.max(prev.length, text.length)
  const a = [...prev.padStart(n, ' ')], b = [...text.padStart(n, ' ')]
  const out: Anim[] = [], kids: HTMLElement[] = []
  const f = Math.min(2, Math.max(0.5, dur / 0.9)) // follows the 0.5x speed toggle
  let k = 0
  for (let i = 0; i < n; i++) {
    if (b[i] === ' ' && a[i] === ' ') continue
    if (a[i] === b[i]) { kids.push(cell(b[i])); continue }
    const wrap = document.createElement('span')
    wrap.className = 'rl-slot'
    const t = delay + STAGGER * f * k++
    if (b[i] !== ' ') {
      const nu = cell(b[i]); nu.style.opacity = '0'; wrap.append(nu)
      out.push(animate(nu, { y: ['-0.5em', '0em'], opacity: [0, 1] }, { delay: t + (OUT - OVERLAP) * f, y: { duration: IN * f, ease: IN_EASE }, opacity: { duration: IN * f * 0.8, ease: 'linear' } }))
    }
    if (a[i] !== ' ') {
      const old = cell(a[i]); old.classList.add('rl-out'); wrap.append(old)
      out.push(animate(old, { y: ['0em', '0.5em'], opacity: [1, 0] }, { delay: t, y: { duration: OUT * f, ease: OUT_EASE }, opacity: { duration: OUT * f, ease: 'linear' } }))
    }
    kids.push(wrap)
  }
  el.replaceChildren(...kids)
  return out
}
