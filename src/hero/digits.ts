// DM Sans has no tabular figures (no `tnum` feature), so font-variant-numeric does nothing.
// Instead every digit is rendered in its own fixed-width cell (see .tn-d in hero.css).
export function setDigits(el: HTMLElement, text: string) {
  if (el.dataset.v === text) return
  el.dataset.v = text
  el.replaceChildren(...[...text].map(c => {
    const s = document.createElement('span')
    if (/\d/.test(c)) s.className = 'tn-d'
    s.textContent = c
    return s
  }))
}
