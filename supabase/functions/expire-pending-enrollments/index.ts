// cancels paid course requests nobody confirmed in 7 days. cron runs this daily
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, handle, HttpError, isCron, json, sendEmail } from '../_shared/guard.ts'

serve(handle(async (req) => {
  if (!(await isCron(req))) throw new HttpError(401, 'Not allowed')

  const { data: expired, error } = await db.rpc('expire_pending')
  if (error) throw error

  let failed = 0
  for (const person of expired) {
    try {
      await sendEmail({
        to: person.email,
        subject: `Your request for ${person.title} was cancelled`,
        html: `<p>Hi ${esc(person.name)},</p>
          <p>Your place in <strong>${esc(person.title)}</strong> wasn't confirmed within 7 days, so the request was cancelled.</p>
          <p>If you've already paid, contact the instructor. You can ask for a place again from the course page.</p>
          <p>The UniqueBrains Team</p>`,
      })
    } catch (err) {
      console.error('Expiry email failed:', err)
      failed++
    }
  }
  return json({ expired: expired.length, failed })
}))
