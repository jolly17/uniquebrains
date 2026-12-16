// one email a day per person with their digest notifications. cron runs this once a day
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, handle, HttpError, isCron, json, sendEmail } from '../_shared/guard.ts'
import { unsubscribePage, unsubscribeUrl } from '../_shared/unsub.ts'

type Row = { id: string; user_id: string; email: string; name: string; title: string; body: string | null; link: string | null }

serve(handle(async (req) => {
  if (!(await isCron(req))) throw new HttpError(401, 'Not allowed')

  // marks what it returns, so two runs can't send the same thing
  const { data, error } = await db.rpc('claim_digest')
  if (error) throw error

  const people = new Map<string, Row[]>()
  for (const row of data as Row[]) people.set(row.user_id, [...(people.get(row.user_id) ?? []), row])

  let sent = 0
  let failed = 0
  for (const [userId, rows] of people) {
    try {
      const items = rows
        .map((r) => {
          const text = esc(r.title) + (r.body ? ` - ${esc(r.body)}` : '')
          return `<li>${r.link?.startsWith('/') ? `<a href="https://uniquebrains.org${esc(r.link)}">${text}</a>` : text}</li>`
        })
        .join('')
      await sendEmail({
        to: rows[0].email,
        subject: rows.length === 1 ? 'You have 1 update on UniqueBrains' : `You have ${rows.length} updates on UniqueBrains`,
        html: `<p>Hi ${esc(rows[0].name)},</p>
          <p>Here is what happened in the last day.</p>
          <ul>${items}</ul>
          <p><a href="https://uniquebrains.org/notifications">Open your notifications</a></p>
          <p style="font-size: 14px; color: #555;">
            <a href="${esc(await unsubscribePage(userId, 'digest'))}">Stop the daily digest</a> or
            <a href="https://uniquebrains.org/settings/notifications">change what you get</a>.
          </p>`,
        unsubscribe: await unsubscribeUrl(userId, 'digest'),
      })
      sent++
    } catch (err) {
      console.error('Digest email failed:', err)
      failed++
      // try again next run
      await db.from('notifications').update({ digested_at: null }).in('id', rows.map((r) => r.id))
    }
  }
  return json({ sent, failed })
}))
