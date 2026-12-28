// The site's only server code: POST /api/beta saves an email to the BETA_SIGNUPS KV namespace.
// Everything else is a static file from dist (see wrangler.jsonc).
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  BETA_SIGNUPS: {
    get(key: string): Promise<string | null>
    put(key: string, value: string): Promise<void>
  }
  BETA_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const reply = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

async function signUp(request: Request, env: Env) {
  if (request.method !== 'POST') return reply(405, { error: 'method' })
  // Requiring JSON means other sites can't post here from a visitor's browser.
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply(415, { error: 'type' })

  const { success } = await env.BETA_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' })
  if (!success) return reply(429, { error: 'limit' })

  const body = await request.json().catch(() => null) as { email?: unknown; website?: unknown } | null
  // `website` is a hidden field people never see. Bots fill it in; tell them it worked and save nothing.
  if (body?.website) return reply(200, { ok: true })

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !EMAIL.test(email)) return reply(400, { error: 'email' })

  // One entry per address; signing up again keeps the original date.
  if (!(await env.BETA_SIGNUPS.get(email))) await env.BETA_SIGNUPS.put(email, new Date().toISOString())
  return reply(200, { ok: true })
}

export default {
  async fetch(request: Request, env: Env) {
    if (new URL(request.url).pathname !== '/api/beta') return env.ASSETS.fetch(request)
    try {
      return await signUp(request, env)
    } catch (error) {
      console.error(error)
      return reply(500, { error: 'server' })
    }
  },
}
