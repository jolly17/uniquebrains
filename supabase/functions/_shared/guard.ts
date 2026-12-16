// shared bits for the email functions: who's calling, a service client, escaping and sending
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const CRON_SECRET = Deno.env.get('CRON_SECRET')
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-application-name, x-cron-secret',
}

export const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const bearer = (req: Request) => req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''

// cron jobs, db triggers and webhooks call with the service key or the cron secret
export function isService(req: Request) {
  const token = bearer(req)
  if (token && token === SERVICE_KEY) return true
  const secret = req.headers.get('x-cron-secret')
  return !!CRON_SECRET && secret === CRON_SECRET
}

// the scheduled jobs send a secret kept in the database vault
export async function isCron(req: Request) {
  if (isService(req)) return true
  const secret = req.headers.get('x-cron-secret')
  if (!secret) return false
  const { data } = await db.rpc('is_cron_secret', { token: secret })
  return data === true
}

// the signed in user behind the request. the anon key isn't a user, so it gets a 401
export async function requireUser(req: Request) {
  const token = bearer(req)
  if (!token) throw new HttpError(401, 'Not signed in')
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Not signed in')
  return data.user.id
}

export function requireService(req: Request) {
  if (!isService(req)) throw new HttpError(401, 'Not allowed')
}

export async function isAdmin(userId: string) {
  const { data } = await db.from('profiles').select('role').eq('id', userId).maybeSingle()
  return data?.role === 'admin'
}

export async function teaches(userId: string, courseId: string) {
  const { data } = await db.from('courses').select('instructor_id').eq('id', courseId).maybeSingle()
  return !!data && data.instructor_id === userId
}

// paid courses keep their link in a members only table
export async function meetingLink(courseId: string, publicLink?: string | null) {
  if (publicLink) return publicLink
  const { data } = await db.from('course_links').select('meeting_link').eq('course_id', courseId).maybeSingle()
  return (data?.meeting_link as string | undefined) ?? null
}

export async function activeStudentEmails(courseId: string, exclude?: string) {
  const { data, error } = await db
    .from('enrollments')
    .select('student_id, profiles!student_id(email)')
    .eq('course_id', courseId)
    .eq('status', 'active')
  if (error) throw error
  return (data ?? [])
    .filter((e) => e.student_id !== exclude)
    .map((e) => (e.profiles as { email?: string } | null)?.email)
    .filter((email): email is string => !!email)
}

export const fullName = (p?: { full_name?: string | null; first_name?: string | null; last_name?: string | null } | null) =>
  p?.full_name || [p?.first_name, p?.last_name].filter(Boolean).join(' ') || 'Someone'

// everything that ends up in an email body goes through this
export function esc(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// html-safe copy of a template's data. links that aren't http(s) are dropped
export function escapeAll<T extends object>(data: T): T {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    // addresses are only used as recipients, never shown
    if (/email/i.test(key)) out[key] = value
    else if (/link|url/i.test(key) && typeof value === 'string') out[key] = esc(safeUrl(value))
    else if (typeof value === 'string') out[key] = esc(value)
    else if (Array.isArray(value)) out[key] = value.map((v) => (typeof v === 'string' ? esc(v) : v))
    else out[key] = value
  }
  return out as T
}

// only http(s) links make it into emails
export const safeUrl = (url?: string | null) => (url && /^https?:\/\//i.test(url) ? url : '')

// subjects are plain text, just keep them on one line
export const plain = (value: unknown) => String(value ?? '').replace(/[\r\n]+/g, ' ').slice(0, 200)

// templates build subjects from already escaped values, undo that for the plain text subject
const unescape = (value: string) =>
  value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&')

export async function sendEmail({
  to,
  bcc,
  subject,
  html,
  attachments,
  unsubscribe,
}: {
  to: string
  bcc?: string[]
  subject: string
  html: string
  attachments?: unknown[]
  unsubscribe?: string
}) {
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY environment variable is not set')
  const body: Record<string, unknown> = {
    from: 'UniqueBrains <hello@uniquebrains.org>',
    to: [to],
    subject: plain(unescape(subject)),
    html,
    reply_to: 'hello@uniquebrains.org',
  }
  if (bcc?.length) body.bcc = bcc
  if (attachments?.length) body.attachments = attachments
  if (unsubscribe) {
    body.headers = { 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${RESEND_API_KEY}` },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Resend API error: ${JSON.stringify(await res.json())}`)
  return await res.json()
}

// wraps a handler with cors, json errors and the 401/403s above
export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    try {
      return await fn(req)
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status)
      console.error('Error:', error)
      return json({ error: (error as Error).message }, 500)
    }
  }
}
