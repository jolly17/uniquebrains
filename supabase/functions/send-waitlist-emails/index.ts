// tells people on a waitlist that a spot opened. cron runs this every 15 minutes
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, handle, HttpError, isCron, json, sendEmail } from '../_shared/guard.ts'

serve(handle(async (req) => {
  if (!(await isCron(req))) throw new HttpError(401, 'Not allowed')

  const { data: waiting, error } = await db.rpc('claim_waitlist')
  if (error) throw error

  let failed = 0
  for (const person of waiting) {
    try {
      await sendEmail({
        to: person.email,
        subject: `A spot opened in ${person.title}`,
        html: `<p>Hi ${esc(person.name)},</p>
          <p>A spot has opened in <strong>${esc(person.title)}</strong>. Spots go to whoever enrolls first.</p>
          <p><a href="https://uniquebrains.org/courses/${person.course_id}">View the course</a></p>
          <p>The UniqueBrains Team</p>`,
      })
    } catch (err) {
      console.error('Waitlist email failed:', err)
      failed++
      // try again next run
      await db.from('course_waitlist').update({ notified_at: null }).eq('id', person.id)
    }
  }
  return json({ sent: waiting.length - failed, failed })
}))
