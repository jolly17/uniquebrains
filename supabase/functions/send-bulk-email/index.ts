// admin or the course's instructor emails everyone actively enrolled in a course
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { activeStudentEmails, db, esc, fullName, handle, HttpError, isAdmin, json, requireUser, sendEmail } from '../_shared/guard.ts'

interface BulkEmailData {
  subject: string
  message: string
  courseTitle: string
  courseId: string
  recipientEmails: string[]
  senderName: string
}

serve(handle(async (req) => {
  const userId = await requireUser(req)
  const { courseId, subject, message } = await req.json()
  if (typeof courseId !== 'string') throw new HttpError(400, 'courseId is required')
  if (!subject?.trim() || !message?.trim()) throw new HttpError(400, 'Subject and message are required')

  const { data: course } = await db
    .from('courses')
    .select('title, instructor_id')
    .eq('id', courseId)
    .maybeSingle()
  if (!course) throw new HttpError(404, 'Course not found')
  const admin = await isAdmin(userId)
  if (!admin && course.instructor_id !== userId) throw new HttpError(403, 'Not allowed')

  const recipientEmails = await activeStudentEmails(courseId)
  if (!recipientEmails.length) return json({ success: true, message: 'No recipients to email' })

  // one class email an hour per course, the log row is also the lock
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await db
    .from('bulk_email_log')
    .select('id', { count: 'exact', head: true })
    .eq('course_id', courseId)
    .gt('sent_at', hourAgo)
  if (count) throw new HttpError(429, 'You already emailed this class in the last hour. Please wait a bit.')
  const { error: logError } = await db.from('bulk_email_log').insert({ course_id: courseId, sender_id: userId })
  if (logError) throw logError

  const { data: sender } = await db.from('profiles').select('full_name, first_name, last_name').eq('id', userId).maybeSingle()

  await sendBulkEmail({
    subject: String(subject).slice(0, 200),
    message: String(message).slice(0, 10000),
    courseTitle: course.title,
    courseId,
    recipientEmails,
    senderName: fullName(sender),
  })
  return json({ success: true, emailsSent: recipientEmails.length })
}))

async function sendBulkEmail(data: BulkEmailData) {
  // Convert newlines to HTML breaks for the message
  const formattedMessage = esc(data.message).replace(/\n/g, '<br>')

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
        .message-box { background: #f9fafb; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #4f46e5; }
        .button { display: inline-block; background: #4f46e5; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
        .course-badge { display: inline-block; background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 14px; margin-top: 10px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📧 Message from UniqueBrains</h1>
          <div class="course-badge">${esc(data.courseTitle)}</div>
        </div>
        <div class="content">
          <p>Hello,</p>
          
          <p>You're receiving this message because you're enrolled in <strong>${esc(data.courseTitle)}</strong>.</p>
          
          <div class="message-box">
            <p style="margin: 0;">${formattedMessage}</p>
          </div>
          
          <p>Click below to view your course:</p>
          
          <a href="https://uniquebrains.org/learn/course/${encodeURIComponent(data.courseId)}" class="button" style="color: #ffffff !important;">View Course</a>
          
          <p>Best regards,</p>
          <p><strong>${esc(data.senderName)}</strong><br>Sent through UniqueBrains</p>
        </div>
        <div class="footer">
          <p>UniqueBrains - Celebrating Neurodiversity in Learning</p>
          <p><a href="https://uniquebrains.org">uniquebrains.org</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  // Send single email with BCC to all recipients
  return await sendEmail({
    to: 'hello@uniquebrains.org', // Primary recipient (required by Resend)
    bcc: data.recipientEmails, // All actual recipients in BCC
    subject: `[${data.courseTitle}] ${data.subject}`,
    html,
  })
}
