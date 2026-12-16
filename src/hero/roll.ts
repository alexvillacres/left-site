import { animate } from 'motion'

// DM Sans has no tabular figures (no `tnum` feature), so every digit sits in a fixed-width cell.
// Number changes "roll": each changed character slides down and fades out while its replacement
// drops in from above and fades in, staggered left to right. Strings are aligned on the right.

type Anim = ReturnType<typeof animate>
const EASE = [0.77, 0, 0.175, 1] as const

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
  const d = dur * 0.55, gap = Math.min(0.06, dur * 0.08)
  let k = 0
  for (let i = 0; i < n; i++) {
    if (b[i] === ' ' && a[i] === ' ') continue
    if (a[i] === b[i]) { kids.push(cell(b[i])); continue }
    const wrap = document.createElement('span')
    wrap.className = 'rl-slot'
    const t = delay + gap * k++
    if (b[i] !== ' ') {
      const nu = cell(b[i]); nu.style.opacity = '0'; wrap.append(nu)
      out.push(animate(nu, { y: ['-0.45em', '0em'], opacity: [0, 1] }, { duration: d, delay: t + d * 0.25, ease: EASE }))
    }
    if (a[i] !== ' ') {
      const old = cell(a[i]); old.classList.add('rl-out'); wrap.append(old)
      out.push(animate(old, { y: ['0em', '0.45em'], opacity: [1, 0] }, { duration: d, delay: t, ease: EASE }))
    }
    kids.push(wrap)
  }
  el.replaceChildren(...kids)
  return out
}
