// signed unsubscribe links: user id + type, no login needed
import { db } from './guard.ts'

const SECRET = Deno.env.get('UNSUBSCRIBE_SECRET') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const enc = new TextEncoder()

const b64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

async function sign(payload: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return b64(await crypto.subtle.sign('HMAC', key, enc.encode(payload)))
}

// type is a notification type, or 'digest' for the daily digest
export async function unsubscribeToken(userId: string, type: string) {
  const payload = `${userId}.${type}`
  return `${payload}.${await sign(payload)}`
}

export async function readToken(token: string) {
  const [userId, type, sig] = token.split('.')
  if (!userId || !type || !sig || sig !== (await sign(`${userId}.${type}`))) return null
  return { userId, type }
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
