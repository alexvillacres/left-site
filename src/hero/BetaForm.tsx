import { useEffect, useLayoutEffect, useRef, useState, type SubmitEvent } from 'react'

const ERRORS = {
  email: 'Check your email address and try again.',
  limit: 'Too many tries. Wait a minute and try again.',
  failed: 'That didn’t go through. Try again.',
}

// Stands in for the App Store button until Left is approved. Posts to worker/index.ts.
export function BetaForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState<keyof typeof ERRORS | null>(null)
  const [email, setEmail] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const sizer = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const done = useRef<HTMLParagraphElement>(null)

  // The form is gone once it's sent, so move focus to the confirmation, which also reads it out.
  useEffect(() => { if (state === 'done') done.current?.focus() }, [state])

  // Widen the pill to fit a long email, a little ahead of the text so it never scrolls while typing.
  // The pill is centred, so it grows both ways; hero.css sets the smallest and largest widths.
  useLayoutEffect(() => {
    if (!form.current || !input.current || !sizer.current) return
    const rest = form.current.offsetWidth - input.current.offsetWidth
    form.current.style.width = `${Math.ceil(sizer.current.offsetWidth + rest) + 32}px`
  }, [email])

  const fail = (e: keyof typeof ERRORS) => { setError(e); setState('idle'); input.current?.focus() }

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (state === 'sending') return
    const data = new FormData(e.currentTarget)
    if (!input.current!.value.trim() || !input.current!.checkValidity()) return fail('email')
    setError(null)
    setState('sending')
    try {
      const res = await fetch('/api/beta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), website: data.get('website') }),
      })
      if (res.ok) setState('done')
      else fail(res.status === 400 ? 'email' : res.status === 429 ? 'limit' : 'failed')
    } catch {
      fail('failed')
    }
  }

  if (state === 'done') return <p className="beta-done" ref={done} tabIndex={-1}>You’re on the list. I’ll email you about the beta.</p>

  return (
    <form ref={form} className="beta" onSubmit={submit} noValidate>
      <input ref={input} className="beta-email" type="email" name="email" placeholder="Email address" aria-label="Email address"
        autoComplete="email" maxLength={254} required aria-invalid={error === 'email'} aria-describedby="beta-error"
        value={email} onChange={e => { setEmail(e.target.value); setError(null) }} />
      <span ref={sizer} className="beta-email beta-sizer" aria-hidden="true">{email}</span>
      <input className="beta-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button type="submit" aria-disabled={state === 'sending'}>Sign up for beta</button>
      <p className="beta-error" id="beta-error" role="alert">{error && ERRORS[error]}</p>
    </form>
  )
}
