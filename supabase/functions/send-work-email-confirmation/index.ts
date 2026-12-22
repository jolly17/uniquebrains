// Supabase Edge Function for sending work-email confirmation links via Resend
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, handle, HttpError, json, requireUser, sendEmail } from '../_shared/guard.ts'

const APP_URL = (Deno.env.get('APP_URL') ?? 'https://uniquebrains.org').replace(/\/+$/, '')
const MAX_PER_REQUEST_PER_DAY = 3
const MAX_PER_USER_PER_DAY = 10
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return toHex(new Uint8Array(digest))
}

serve(handle(async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed')

  const userId = await requireUser(req)
  const body = await req.json().catch(() => ({}))
  const requestId = typeof body?.requestId === 'string' ? body.requestId.trim() : ''
  if (!requestId) {
    throw new HttpError(400, 'requestId is required')
  }

  const { data: claim, error: claimErr } = await db
    .from('care_claims')
    .select('id, user_id, resource_id, status, work_email, email_confirmed_at')
    .eq('id', requestId)
    .maybeSingle()

  if (claimErr) throw claimErr
  if (!claim || claim.user_id !== userId) {
    throw new HttpError(404, 'Request not found')
  }
  if (claim.status !== 'awaiting_email' || claim.email_confirmed_at) {
    throw new HttpError(409, 'Request is not awaiting email confirmation')
  }
  if (!claim.work_email) {
    throw new HttpError(400, 'No work email is set on this request')
  }

  const dayAgo = new Date(Date.now() - TOKEN_TTL_MS).toISOString()

  const [{ count: reqCount, error: reqCountErr }, { count: userCount, error: userCountErr }] = await Promise.all([
    db
      .from('work_email_send_log')
      .select('id', { count: 'exact', head: true })
      .eq('request_id', requestId)
      .gte('sent_at', dayAgo),
    db
      .from('work_email_send_log')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('sent_at', dayAgo),
  ])
  if (reqCountErr) throw reqCountErr
  if (userCountErr) throw userCountErr

  if ((reqCount ?? 0) >= MAX_PER_REQUEST_PER_DAY) {
    throw new HttpError(429, 'Too many confirmation emails sent for this request today')
  }
  if ((userCount ?? 0) >= MAX_PER_USER_PER_DAY) {
    throw new HttpError(429, 'Daily confirmation email limit reached')
  }

  const randomBytes = new Uint8Array(32)
  crypto.getRandomValues(randomBytes)
  const token = toHex(randomBytes)
  const tokenHash = await sha256Hex(token)
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString()

  const { error: updateErr } = await db
    .from('care_claims')
    .update({
      email_token_hash: tokenHash,
      email_token_expires_at: expiresAt,
    })
    .eq('id', requestId)
    .eq('user_id', userId)
    .eq('status', 'awaiting_email')

  if (updateErr) throw updateErr

  const { error: logErr } = await db
    .from('work_email_send_log')
    .insert({ request_id: requestId, user_id: userId })
  if (logErr) throw logErr

  const { data: resource } = await db
    .from('care_resources')
    .select('name')
    .eq('id', claim.resource_id)
    .maybeSingle()

  const practiceName = resource?.name || 'your practice'
  const confirmUrl = `${APP_URL}/claims/confirm?token=${encodeURIComponent(token)}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-radius: 8px; }
        .button { display: inline-block; background: #4f46e5; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 13px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="content">
          <h2 style="margin-top: 0; color: #111827;">Confirm your work email</h2>
          <p>Click the button below to confirm your work email for <strong>${esc(practiceName)}</strong> on UniqueBrains.</p>
          <a href="${esc(confirmUrl)}" class="button" style="color: #ffffff !important;">Confirm work email</a>
          <p style="font-size: 14px; color: #4b5563;">This link expires in 24 hours and only works while signed in to the UniqueBrains account that submitted the request.</p>
          <p style="font-size: 13px; color: #6b7280;">If you didn't request this, you can safely ignore this email.</p>
        </div>
        <div class="footer">
          <p>UniqueBrains · <a href="https://uniquebrains.org">uniquebrains.org</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  await sendEmail({
    to: claim.work_email,
    subject: `Confirm your work email for ${practiceName}`,
    html,
  })

  return json({ success: true })
}))
