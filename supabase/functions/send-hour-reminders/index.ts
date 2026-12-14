// "starts in about an hour" email. cron runs this every 15 minutes
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { activeStudentEmails, db, esc, handle, HttpError, isCron, json, meetingLink, safeUrl, sendEmail } from '../_shared/guard.ts'

serve(handle(async (req) => {
  if (!(await isCron(req))) throw new HttpError(401, 'Not allowed')

  const now = new Date()
  const { data: sessions, error } = await db
    .from('sessions')
    .select('id, title, session_date, course_id, student_id, courses(title, timezone, meeting_link, profiles(email))')
    .eq('status', 'scheduled')
    .gt('session_date', now.toISOString())
    .lte('session_date', new Date(now.getTime() + 60 * 60 * 1000).toISOString())
  if (error) throw error

  let sent = 0
  for (const session of sessions) {
    // claim it first, so the next run skips it
    const claim = { session_id: session.id, reminder_date: session.session_date.slice(0, 10), kind: 'hour' }
    const { data: claimed, error: claimError } = await db
      .from('session_reminder_log')
      .upsert(claim, { onConflict: 'session_id,reminder_date,kind', ignoreDuplicates: true })
      .select('id')
    if (claimError) throw claimError
    if (!claimed.length) continue

    const course = session.courses
    let students
    if (session.student_id) {
      const { data } = await db.from('profiles').select('email').eq('id', session.student_id).single()
      students = data?.email ? [data.email] : []
    } else students = await activeStudentEmails(session.course_id)

    const time = new Date(session.session_date).toLocaleString('en-US', {
      weekday: 'long',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: course.timezone || 'UTC',
      timeZoneName: 'short',
    })
    const link = esc(safeUrl(await meetingLink(session.course_id, course.meeting_link)))
    const emails = [course.profiles?.email, ...students].filter(Boolean)
    for (let i = 0; i < emails.length; i += 50) {
      await sendEmail({
        to: 'hello@uniquebrains.org',
        bcc: emails.slice(i, i + 50),
        subject: `Starting soon: ${course.title}`,
        html: `<p><strong>${esc(session.title)}</strong> (${esc(course.title)}) starts in about an hour, ${esc(time)}.</p>
          ${link ? `<p><a href="${link}">Join the session</a></p>` : ''}
          <p>The UniqueBrains Team</p>`,
      })
    }
    sent += emails.length
  }
  return json({ sessions: sessions.length, sent })
}))
