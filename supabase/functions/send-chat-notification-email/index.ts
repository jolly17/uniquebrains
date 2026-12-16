// emails the course when someone posts a group message. the client only sends the message id,
// recipients come from the db so this can't be pointed at arbitrary addresses
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, fullName, handle, HttpError, json, requireUser, sendEmail } from '../_shared/guard.ts'
import { studentEmailsFor, wantsEmail } from '../_shared/prefs.ts'

interface ChatNotificationData {
  senderName: string
  messageContent: string
  courseTitle: string
  courseId: string
  recipientEmails: string[]
  isInstructor: boolean
}

serve(handle(async (req) => {
  const userId = await requireUser(req)
  const { messageId } = await req.json()
  if (typeof messageId !== 'string') throw new HttpError(400, 'messageId is required')

  const { data: message } = await db
    .from('messages')
    .select('id, sender_id, recipient_id, content, course_id, profiles!sender_id(full_name, first_name, last_name)')
    .eq('id', messageId)
    .maybeSingle()
  if (!message || message.sender_id !== userId) throw new HttpError(403, 'Not your message')
  if (message.recipient_id) return json({ success: true, message: 'Direct messages are not emailed' })

  const { data: course } = await db
    .from('courses')
    .select('title, instructor_id, profiles!instructor_id(email)')
    .eq('id', message.course_id)
    .single()
  if (!course) throw new HttpError(404, 'Course not found')

  const isInstructor = course.instructor_id === userId
  const recipientEmails = await studentEmailsFor(message.course_id, 'chat_message', userId)
  const instructorEmail = (course.profiles as { email?: string } | null)?.email
  if (!isInstructor && instructorEmail && (await wantsEmail(course.instructor_id, 'chat_message'))) recipientEmails.unshift(instructorEmail)
  if (!recipientEmails.length) return json({ success: true, message: 'No recipients to notify' })

  await sendChatNotificationEmail({
    senderName: fullName(message.profiles as never),
    messageContent: message.content,
    courseTitle: course.title,
    courseId: message.course_id,
    recipientEmails,
    isInstructor,
  })
  return json({ success: true, emailsSent: recipientEmails.length })
}))

async function sendChatNotificationEmail(data: ChatNotificationData) {
  // Truncate message if too long
  const messagePreview = data.messageContent.length > 150 
    ? data.messageContent.substring(0, 150) + '...' 
    : data.messageContent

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
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>💬 New Message in ${esc(data.courseTitle)}</h1>
        </div>
        <div class="content">
          <p>Hello,</p>
          
          <p><strong>${esc(data.senderName)}</strong> ${data.isInstructor ? '(Instructor)' : ''} sent a message in your course:</p>
          
          <div class="message-box">
            <p style="margin: 0; font-style: italic;">"${esc(messagePreview)}"</p>
          </div>
          
          <p>Click below to view the full message and reply:</p>
          
          <a href="https://uniquebrains.org/learn/course/${encodeURIComponent(data.courseId)}/chat" class="button" style="color: #ffffff !important;">View Message</a>
          
          <p>Stay connected with your course community!</p>
          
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

  // Send single email with BCC to all recipients
  return await sendEmail({
    to: 'hello@uniquebrains.org', // Primary recipient (required by Resend)
    bcc: data.recipientEmails, // All actual recipients in BCC
    subject: `New message from ${data.senderName} in ${data.courseTitle}`,
    html,
  })
}
