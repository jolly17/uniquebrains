// one-click unsubscribe. mail clients post here, the /unsubscribe page posts here too.
// deploy with --no-verify-jwt, the link has no login
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { handle, HttpError, json } from '../_shared/guard.ts'
import { readToken, unsubscribe } from '../_shared/unsub.ts'

serve(handle(async (req) => {
  const url = new URL(req.url)
  let token = url.searchParams.get('token')
  if (!token && req.headers.get('content-type')?.includes('application/json')) {
    token = (await req.json().catch(() => ({}))).token ?? null
  }
  const who = token ? await readToken(token) : null
  if (!who) throw new HttpError(400, 'This link is not valid')
  // a plain visit shows what it would do, only a post changes anything
  if (req.method === 'GET') return json({ type: who.type })
  await unsubscribe(who.userId, who.type)
  return json({ success: true, type: who.type })
}))
