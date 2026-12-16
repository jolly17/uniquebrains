// Supabase Edge Function for sending session deletion notification emails
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, escapeAll, fullName, handle, HttpError, isAdmin, json, plain, requireUser, sendEmail } from '../_shared/guard.ts'
import { studentEmailsFor } from '../_shared/prefs.ts'


interface SessionDeletedData {
  sessionTitle: string
  sessionDate: string
  courseTitle: string
  courseId: string
  instructorName: string
  studentEmails: string[]
}

// the session row is already gone, so the instructor sends its title and date.
// the function checks they teach the course and finds the students itself
serve(handle(async (req) => {
  const userId = await requireUser(req)
  const body = await req.json()
  if (typeof body.courseId !== 'string') throw new HttpError(400, 'courseId is required')

  const { data: course } = await db
    .from('courses')
    .select('title, instructor_id, profiles!instructor_id(full_name, first_name, last_name)')
    .eq('id', body.courseId)
    .maybeSingle()
  if (!course) throw new HttpError(404, 'Course not found')
  if (course.instructor_id !== userId && !(await isAdmin(userId))) throw new HttpError(403, 'Not allowed')

  const studentEmails = await studentEmailsFor(body.courseId, 'session_cancelled')
  if (!studentEmails.length) return json({ success: true, message: 'No students to notify' })

  await sendSessionDeletedEmail({
    sessionTitle: plain(body.sessionTitle),
    sessionDate: String(body.sessionDate ?? ''),
    courseTitle: course.title,
    courseId: body.courseId,
    instructorName: fullName(course.profiles as never),
    studentEmails,
  })
  return json({ success: true, emailsSent: studentEmails.length })
}))

async function sendSessionDeletedEmail(data: SessionDeletedData) {
  const h = escapeAll(data)
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #dc2626; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
        .session-details { background: #fef2f2; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #dc2626; }
        .button { display: inline-block; background: #4f46e5; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚠️ Session Cancelled</h1>
        </div>
        <div class="content">
          <p>Hello,</p>
          
          <p>We're writing to inform you that a session has been cancelled by your instructor:</p>
          
          <div class="session-details">
            <h3 style="margin-top: 0; color: #dc2626;">${h.sessionTitle}</h3>
            <p><strong>Course:</strong> ${h.courseTitle}</p>
            <p><strong>Instructor:</strong> ${h.instructorName}</p>
            <p><strong>Originally scheduled:</strong> ${new Date(data.sessionDate).toLocaleString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric', 
              hour: 'numeric', 
              minute: '2-digit' 
            })}</p>
          </div>
          
          <p>Please check your course page for any updates or rescheduled sessions.</p>
          
          <a href="https://uniquebrains.org/learn/course/${h.courseId}" class="button" style="color: #ffffff !important;">View Course</a>
          
          <p>If you have any questions, please contact your instructor or reach out to us at <a href="mailto:hello@uniquebrains.org">hello@uniquebrains.org</a></p>
          
          <p>Best regards,</p>
          <p>The UniqueBrains Team</p>
        </div>
        <div class="footer">
          <p>UniqueBrains - Celebrating Neurodiversity in Learning</p>
          <p><a href="https://uniquebrains.org">uniquebrains.org</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  // Send single email with BCC to all students
  return await sendEmail({
    to: 'hello@uniquebrains.org', // Primary recipient (required by Resend)
    bcc: data.studentEmails, // All students in BCC
    subject: `Session Cancelled: ${data.sessionTitle}`,
    html,
  })
}
