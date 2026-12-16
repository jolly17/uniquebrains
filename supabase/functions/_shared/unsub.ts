// signed unsubscribe links: user id + type, no login needed
import { db, sendEmail } from './guard.ts'
import type { Recipient } from './prefs.ts'

// its own secret, so rotating the service key doesn't kill links already in inboxes
const SECRET = Deno.env.get('UNSUBSCRIBE_SECRET')
if (!SECRET) throw new Error('UNSUBSCRIBE_SECRET is not set')
const enc = new TextEncoder()

const b64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

const hmacKey = () =>
  crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])

async function sign(payload: string) {
  return b64(await crypto.subtle.sign('HMAC', await hmacKey(), enc.encode(payload)))
}

const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

// type is a notification type, or 'digest' for the daily digest
export async function unsubscribeToken(userId: string, type: string) {
  const payload = `${userId}.${type}`
  return `${payload}.${await sign(payload)}`
}

export async function readToken(token: string) {
  const [userId, type, sig] = token.split('.')
  if (!userId || !type || !sig) return null
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(), unb64(sig), enc.encode(`${userId}.${type}`))
    return ok ? { userId, type } : null
  } catch {
    return null
  }
}

// the one-click address mail clients post to
export async function unsubscribeUrl(userId: string, type: string) {
  return `${Deno.env.get('SUPABASE_URL')}/functions/v1/unsubscribe?token=${await unsubscribeToken(userId, type)}`
}

// the page people land on when they click the link in the email
export async function unsubscribePage(userId: string, type: string) {
  return `https://uniquebrains.org/unsubscribe?token=${await unsubscribeToken(userId, type)}`
}

export async function unsubscribe(userId: string, type: string) {
  const { error } = await db.rpc('unsubscribe_notifications', { p_user: userId, p_type: type })
  if (error) throw error
}

// one mail per person, each with their own unsubscribe link, 10 at a time for Resend's rate limit
export async function sendEach(
  recipients: Recipient[],
  type: string,
  subject: string,
  html: (stopUrl: string) => string,
) {
  let sent = 0
  let failed = 0
  for (let i = 0; i < recipients.length; i += 10) {
    const results = await Promise.allSettled(
      recipients.slice(i, i + 10).map(async (r) =>
        sendEmail({
          to: r.email,
          subject,
          html: html(await unsubscribePage(r.id, type)),
          unsubscribe: await unsubscribeUrl(r.id, type),
        }),
      ),
    )
    for (const res of results) {
      if (res.status === 'fulfilled') sent++
      else {
        failed++
        console.error('Email failed:', res.reason)
      }
    }
  }
  return { sent, failed }
}
