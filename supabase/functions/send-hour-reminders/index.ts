// "starts in about an hour" email. cron runs this every 15 minutes
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, handle, HttpError, isCron, json, meetingLink, safeUrl } from '../_shared/guard.ts'
import { ring, studentsOf, wantingEmail } from '../_shared/prefs.ts'
import { sendEach } from '../_shared/unsub.ts'

serve(handle(async (req) => {
  if (!(await isCron(req))) throw new HttpError(401, 'Not allowed')

  const now = new Date()
  const { data: sessions, error } = await db
    .from('sessions')
    .select('id, title, session_date, course_id, student_id, courses(title, timezone, meeting_link, instructor_id, profiles(email))')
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

    // the untyped client reads this join as a list
    const course = session.courses as unknown as {
      title: string
      timezone: string | null
      meeting_link: string | null
      instructor_id: string
      profiles: { email?: string } | null
    }
    const teacher = { id: course.instructor_id, email: course.profiles?.email ?? '' }
    const students = await studentsOf(session.course_id, session.student_id)
    const people = [teacher, ...students].filter((p) => p.email)

    // the bell for everyone who hasn't switched it off, email only for those who chose it
    await Promise.all(
      people.map((p) =>
        ring(p.id, 'session_reminder', `Starting soon: ${session.title}`, course.title,
          p.id === teacher.id ? '/courses/my-courses' : `/learn/course/${session.course_id}/view`),
      ),
    )

    const time = new Date(session.session_date).toLocaleString('en-US', {
      weekday: 'long',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: course.timezone || 'UTC',
      timeZoneName: 'short',
    })
    const link = esc(safeUrl(await meetingLink(session.course_id, course.meeting_link)))
    const { sent: n } = await sendEach(
      await wantingEmail(people, 'session_reminder'),
      'session_reminder',
      `Starting soon: ${course.title}`,
      (stopUrl) => `<p><strong>${esc(session.title)}</strong> (${esc(course.title)}) starts in about an hour, ${esc(time)}.</p>
        ${link ? `<p><a href="${link}">Join the session</a></p>` : ''}
        <p>The UniqueBrains Team</p>
        <p style="font-size:12px;color:#6b7280"><a href="${esc(stopUrl)}">Stop these reminders</a></p>`,
    )
    sent += n
  }
  return json({ sessions: sessions.length, sent })
}))
