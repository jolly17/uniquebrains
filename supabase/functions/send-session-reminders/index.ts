// Supabase Edge Function for sending session reminder emails via Resend
// This function should be scheduled to run daily via cron job
// IDEMPOTENCY: Uses session_reminder_log table to prevent duplicate emails
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { esc, isCron, meetingLink, plain, safeUrl, sendEmail } from '../_shared/guard.ts'
import { ring, wantingEmail } from '../_shared/prefs.ts'
import { unsubscribePage, unsubscribeUrl } from '../_shared/unsub.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

interface SessionReminderData {
  sessionId: string
  sessionTitle: string
  sessionDate: string
  sessionTime: string
  duration: number
  meetingLink: string | null
  courseTitle: string
  courseId: string
  instructorName: string
  instructorEmail: string
  timezone: string
}

serve(async (req) => {
  console.log('=== Session Reminder Function Invoked ===')
  console.log('Method:', req.method)
  console.log('URL:', req.url)
  
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // only the cron job can run this
  if (!(await isCron(req))) {
    return new Response(JSON.stringify({ error: 'Not allowed' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Handle GET requests (no body to parse)
  if (req.method === 'GET') {
    console.log('GET request - no body to parse')
  }
  
  try {
    // Initialize Supabase client with service role key
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing Supabase environment variables')
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Calculate the time window for tomorrow (24 hours from now)
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    // Set time window: tomorrow at 00:00 to tomorrow at 23:59
    const tomorrowStart = new Date(tomorrow)
    tomorrowStart.setHours(0, 0, 0, 0)
    
    const tomorrowEnd = new Date(tomorrow)
    tomorrowEnd.setHours(23, 59, 59, 999)

    // The reminder_date used for idempotency (the date sessions occur)
    const reminderDate = tomorrowStart.toISOString().split('T')[0] // YYYY-MM-DD

    console.log('Searching for sessions between:', tomorrowStart.toISOString(), 'and', tomorrowEnd.toISOString())
    console.log('Reminder date for idempotency:', reminderDate)

    // Query sessions happening tomorrow
    const { data: sessions, error: sessionsError } = await supabase
      .from('sessions')
      .select(`
        id,
        title,
        session_date,
        duration_minutes,
        status,
        course_id,
        student_id,
        courses (
          id,
          title,
          instructor_id,
          timezone,
          meeting_link,
          profiles (
            id,
            full_name,
            email
          )
        )
      `)
      .eq('status', 'scheduled')
      .gte('session_date', tomorrowStart.toISOString())
      .lte('session_date', tomorrowEnd.toISOString())

    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError)
      throw sessionsError
    }

    console.log(`Found ${sessions?.length || 0} sessions happening tomorrow`)

    if (!sessions || sessions.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No sessions found for tomorrow', count: 0 }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================================
    // IDEMPOTENCY CHECK: Filter out sessions that already had reminders sent
    // ============================================================
    const sessionIds = sessions.map(s => s.id)
    
    const { data: alreadySent, error: logError } = await supabase
      .from('session_reminder_log')
      .select('session_id')
      .in('session_id', sessionIds)
      .eq('reminder_date', reminderDate)
      .eq('kind', 'day')

    if (logError) {
      console.error('Error checking reminder log:', logError)
      // Don't throw - if the log table doesn't exist yet, we still want to proceed
      // but log the error for debugging
      console.warn('Proceeding without idempotency check due to log error')
    }

    const alreadySentSessionIds = new Set((alreadySent || []).map(r => r.session_id))
    const sessionsToProcess = sessions.filter(s => !alreadySentSessionIds.has(s.id))

    if (alreadySentSessionIds.size > 0) {
      console.log(`⚠️ Skipping ${alreadySentSessionIds.size} session(s) that already had reminders sent:`, 
        Array.from(alreadySentSessionIds))
    }

    if (sessionsToProcess.length === 0) {
      console.log('All sessions already had reminders sent. No duplicate emails will be sent.')
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Reminders already sent for all sessions tomorrow',
          sessionsFound: sessions.length,
          sessionsSkipped: alreadySentSessionIds.size,
          emailsSent: 0
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Processing ${sessionsToProcess.length} session(s) that need reminders`)

    let totalEmailsSent = 0
    let totalEmailsFailed = 0

    // Process each session
    for (const session of sessionsToProcess) {
      let sessionEmailsSent = 0
      let sessionEmailsFailed = 0

      try {
        console.log(`Processing session: ${session.title} (${session.id})`)

        // Get enrolled students for this course
        let students = supabase
          .from('enrollments')
          .select(`
            student_id,
            profiles (
              id,
              full_name,
              email
            )
          `)
          .eq('course_id', session.course_id)
          .eq('status', 'active')
        // a one to one session only goes to that student
        if (session.student_id) students = students.eq('student_id', session.student_id)
        const { data: enrollments, error: enrollmentsError } = await students

        if (enrollmentsError) {
          console.error(`Error fetching enrollments for course ${session.course_id}:`, enrollmentsError)
          sessionEmailsFailed++
          totalEmailsFailed++
          continue
        }

        console.log(`Found ${enrollments?.length || 0} enrolled students`)

        // Prepare session data
        const sessionData: SessionReminderData = {
          sessionId: session.id,
          sessionTitle: session.title,
          sessionDate: session.session_date,
          sessionTime: formatSessionTime(session.session_date, session.courses.timezone),
          duration: session.duration_minutes,
          meetingLink: await meetingLink(session.course_id, session.courses.meeting_link),
          courseTitle: session.courses.title,
          courseId: session.courses.id,
          instructorName: session.courses.profiles.full_name,
          instructorEmail: session.courses.profiles.email,
          timezone: session.courses.timezone || 'UTC'
        }

        // the bell for everyone who hasn't switched it off, email only for those who chose it
        const teacher = { id: session.courses.instructor_id as string, email: sessionData.instructorEmail }
        const learners = (enrollments ?? [])
          .filter((e) => e.profiles?.email)
          .map((e) => ({ id: e.student_id as string, email: e.profiles.email as string, name: e.profiles.full_name as string }))
        await Promise.all(
          [teacher, ...learners].map((p) =>
            ring(p.id, 'session_reminder', `Tomorrow: ${session.title}`, session.courses.title,
              p.id === teacher.id ? '/courses/my-courses' : `/learn/course/${session.course_id}/view`),
          ),
        )

        const stop = async (id: string) => ({
          page: await unsubscribePage(id, 'session_reminder'),
          post: await unsubscribeUrl(id, 'session_reminder'),
        })

        for (const person of await wantingEmail([teacher, ...learners], 'session_reminder')) {
          try {
            const links = await stop(person.id)
            if (person.id === teacher.id) await sendInstructorReminderEmail(sessionData, links)
            else await sendStudentReminderEmail(sessionData, (person as (typeof learners)[number]).name, person.email, links)
            sessionEmailsSent++
          } catch (error) {
            console.error(`✗ Failed to send reminder to ${person.email}`, error)
            sessionEmailsFailed++
          }
        }

        // ============================================================
        // LOG: Record that reminders were sent for this session
        // Uses UPSERT with ON CONFLICT to handle race conditions
        // ============================================================
        const { error: insertError } = await supabase
          .from('session_reminder_log')
          .upsert(
            {
              session_id: session.id,
              reminder_date: reminderDate,
              emails_sent: sessionEmailsSent,
              emails_failed: sessionEmailsFailed,
            },
            { onConflict: 'session_id,reminder_date,kind' }
          )

        if (insertError) {
          console.error(`Error logging reminder for session ${session.id}:`, insertError)
          // Non-fatal: emails were already sent, just log the error
        } else {
          console.log(`✓ Logged reminder for session ${session.id} (${sessionEmailsSent} sent, ${sessionEmailsFailed} failed)`)
        }

      } catch (error) {
        console.error(`Error processing session ${session.id}:`, error)
        sessionEmailsFailed++
      }

      totalEmailsSent += sessionEmailsSent
      totalEmailsFailed += sessionEmailsFailed
    }

    console.log(`=== Summary ===`)
    console.log(`Sessions found: ${sessions.length}`)
    console.log(`Sessions skipped (already sent): ${alreadySentSessionIds.size}`)
    console.log(`Sessions processed: ${sessionsToProcess.length}`)
    console.log(`Emails sent: ${totalEmailsSent}`)
    console.log(`Emails failed: ${totalEmailsFailed}`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        sessionsFound: sessions.length,
        sessionsSkipped: alreadySentSessionIds.size,
        sessionsProcessed: sessionsToProcess.length,
        emailsSent: totalEmailsSent,
        emailsFailed: totalEmailsFailed
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('=== ERROR in Session Reminder Function ===')
    console.error('Error message:', error.message)
    console.error('Error stack:', error.stack)
    return new Response(
      JSON.stringify({ error: error.message, stack: error.stack }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function formatSessionTime(sessionDate: string, timezone: string): string {
  const date = new Date(sessionDate)
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
    timeZoneName: 'short'
  }
  return date.toLocaleString('en-US', options)
}

function formatMultipleTimezones(sessionDate: string): string {
  const date = new Date(sessionDate)
  const timezones = [
    { name: 'IST', tz: 'Asia/Kolkata' },
    { name: 'GMT', tz: 'Europe/London' },
    { name: 'EST', tz: 'America/New_York' },
    { name: 'PST', tz: 'America/Los_Angeles' }
  ]
  
  const times = timezones.map(({ name, tz }) => {
    const options: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: tz,
      hour12: true
    }
    const time = date.toLocaleString('en-US', options)
    return `${time} ${name}`
  })
  
  return times.join(' | ')
}

function formatDateOnly(sessionDate: string): string {
  const date = new Date(sessionDate)
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }
  return date.toLocaleString('en-US', options)
}

function generateGoogleCalendarLink(data: SessionReminderData): string {
  const startDate = new Date(data.sessionDate)
  const endDate = new Date(startDate.getTime() + data.duration * 60000)
  
  // Format dates for Google Calendar (YYYYMMDDTHHmmssZ)
  const formatGoogleDate = (date: Date) => {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  }
  
  const title = encodeURIComponent(`${data.courseTitle}: ${data.sessionTitle}`)
  const description = encodeURIComponent(
    `Course: ${data.courseTitle}\nInstructor: ${data.instructorName}\n${data.meetingLink ? `Meeting Link: ${data.meetingLink}` : 'Meeting link will be shared by instructor'}`
  )
  const location = encodeURIComponent(data.meetingLink || 'Online')
  const dates = `${formatGoogleDate(startDate)}/${formatGoogleDate(endDate)}`
  
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${description}&location=${location}`
}

type StopLinks = { page: string; post: string }

async function sendInstructorReminderEmail(data: SessionReminderData, stop: StopLinks) {
  const h = {
    instructorName: esc(data.instructorName),
    sessionTitle: esc(data.sessionTitle),
    courseTitle: esc(data.courseTitle),
    meetingLink: esc(safeUrl(data.meetingLink)),
  }
  const meetingLinkSection = h.meetingLink
    ? `<p><strong>Meeting Link:</strong> <a href="${h.meetingLink}" style="color: #4f46e5;">${h.meetingLink}</a></p>`
    : `<p><em>Note: Please share the meeting link with your students before the session.</em></p>`

  const dateOnly = formatDateOnly(data.sessionDate)
  const timezones = formatMultipleTimezones(data.sessionDate)
  const calendarLink = generateGoogleCalendarLink({
    ...data,
    meetingLink: safeUrl(data.meetingLink),
  })

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
        .session-details { background: #f9fafb; padding: 20px; border-radius: 6px; margin: 20px 0; }
        .timezone-box { background: #ecfdf5; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #10b981; }
        .button { display: inline-block; background: #10b981; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⏰ Session Reminder - Tomorrow!</h1>
        </div>
        <div class="content">
          <p>Hi ${h.instructorName},</p>
          
          <p>This is a friendly reminder that you have a session scheduled for <strong>tomorrow</strong>:</p>
          
          <div class="session-details">
            <h3 style="margin-top: 0;">${h.sessionTitle}</h3>
            <p><strong>Course:</strong> ${h.courseTitle}</p>
            <p><strong>Date:</strong> ${dateOnly}</p>
            <p><strong>Duration:</strong> ${data.duration} minutes</p>
            ${meetingLinkSection}
          </div>
          
          <div class="timezone-box">
            <p style="margin: 0 0 8px 0; font-weight: 600; color: #065f46;">🌍 Session Time (Multiple Timezones):</p>
            <p style="margin: 0; font-size: 14px; color: #1f2937;">${timezones}</p>
          </div>
          
          <div style="text-align: center; margin: 20px 0;">
            <a href="${esc(calendarLink)}" class="button" style="background: #059669; color: #ffffff !important; text-decoration: none;">📅 Add to Calendar</a>
          </div>
          
          <p>Make sure you're prepared and ready to inspire your students! 🌟</p>
          
          <a href="https://uniquebrains.org/teach/course/${data.courseId}/manage?tab=students" class="button" style="color: #ffffff !important;">View Course Dashboard</a>
          
          <p>If you need to make any changes, please update your course details or contact us at <a href="mailto:hello@uniquebrains.org">hello@uniquebrains.org</a></p>
          
          <p>Best wishes,</p>
          <p>The UniqueBrains Team</p>
        </div>
        <div class="footer">
          <p>UniqueBrains - Celebrating Neurodiversity in Learning</p>
          <p><a href="https://uniquebrains.org">uniquebrains.org</a></p>
          <p><a href="${esc(stop.page)}">Stop these reminders</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  return await sendEmail({
    to: data.instructorEmail,
    subject: plain(`Reminder: ${data.sessionTitle} - Tomorrow`),
    html,
    unsubscribe: stop.post,
  })
}

async function sendStudentReminderEmail(
  data: SessionReminderData,
  studentName: string,
  studentEmail: string,
  stop: StopLinks
) {
  const h = {
    studentName: esc(studentName),
    instructorName: esc(data.instructorName),
    sessionTitle: esc(data.sessionTitle),
    courseTitle: esc(data.courseTitle),
    meetingLink: esc(safeUrl(data.meetingLink)),
  }
  const meetingLinkSection = h.meetingLink
    ? `<p><strong>Meeting Link:</strong> <a href="${h.meetingLink}" style="color: #4f46e5;">${h.meetingLink}</a></p>`
    : `<p><em>Your instructor will share the meeting link before the session.</em></p>`

  const dateOnly = formatDateOnly(data.sessionDate)
  const timezones = formatMultipleTimezones(data.sessionDate)
  const calendarLink = generateGoogleCalendarLink({
    ...data,
    meetingLink: safeUrl(data.meetingLink),
  })

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
        .session-details { background: #f9fafb; padding: 20px; border-radius: 6px; margin: 20px 0; }
        .timezone-box { background: #eff6ff; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #4f46e5; }
        .button { display: inline-block; background: #4f46e5; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⏰ Class Reminder - Tomorrow!</h1>
        </div>
        <div class="content">
          <p>Hi ${h.studentName},</p>
          
          <p>This is a friendly reminder that you have a class session scheduled for <strong>tomorrow</strong>:</p>
          
          <div class="session-details">
            <h3 style="margin-top: 0;">${h.sessionTitle}</h3>
            <p><strong>Course:</strong> ${h.courseTitle}</p>
            <p><strong>Instructor:</strong> ${h.instructorName}</p>
            <p><strong>Date:</strong> ${dateOnly}</p>
            <p><strong>Duration:</strong> ${data.duration} minutes</p>
            ${meetingLinkSection}
          </div>
          
          <div class="timezone-box">
            <p style="margin: 0 0 8px 0; font-weight: 600; color: #1e40af;">🌍 Session Time (Multiple Timezones):</p>
            <p style="margin: 0; font-size: 14px; color: #1f2937;">${timezones}</p>
          </div>
          
          <div style="text-align: center; margin: 20px 0;">
            <a href="${esc(calendarLink)}" class="button" style="background: #7c3aed; color: #ffffff !important; text-decoration: none;">📅 Add to Calendar</a>
          </div>
          
          <p>We're excited to see you in class! Don't forget to:</p>
          <ul>
            <li>Review any materials or homework beforehand</li>
            <li>Test your audio and video setup</li>
            <li>Join a few minutes early to get settled</li>
          </ul>
          
          <a href="https://uniquebrains.org/learn/course/${data.courseId}" class="button" style="color: #ffffff !important;">View Course Details</a>
          
          <p>If you have any questions, feel free to reach out to us at <a href="mailto:hello@uniquebrains.org">hello@uniquebrains.org</a></p>
          
          <p>See you tomorrow! 🌟</p>
          <p>The UniqueBrains Team</p>
        </div>
        <div class="footer">
          <p>UniqueBrains - Celebrating Neurodiversity in Learning</p>
          <p><a href="https://uniquebrains.org">uniquebrains.org</a></p>
          <p><a href="${esc(stop.page)}">Stop these reminders</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  return await sendEmail({
    to: studentEmail,
    subject: plain(`Reminder: ${data.courseTitle} - Tomorrow`),
    html,
    unsubscribe: stop.post,
  })
}
