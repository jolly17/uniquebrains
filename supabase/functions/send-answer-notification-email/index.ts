// tells the asker someone answered. the client sends the answer id, the rest comes from the db
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, fullName, handle, HttpError, json, requireUser, sendEmail } from '../_shared/guard.ts'
import { wantsEmail } from '../_shared/prefs.ts'
import { unsubscribePage, unsubscribeUrl } from '../_shared/unsub.ts'

interface AnswerNotificationData {
  questionTitle: string
  questionId: string
  topicSlug: string
  answerAuthorName: string
  answerContent: string
  questionAuthorEmail: string
  unsubscribe: string
  unsubscribePage: string
}

serve(handle(async (req) => {
  const userId = await requireUser(req)
  const { answerId } = await req.json()
  if (typeof answerId !== 'string') throw new HttpError(400, 'answerId is required')

  const { data: answer } = await db
    .from('answers')
    .select('id, author_id, content, is_anonymous, question_id, profiles:author_id(first_name, last_name, is_verified_professional)')
    .eq('id', answerId)
    .maybeSingle()
  if (!answer || answer.author_id !== userId) throw new HttpError(403, 'Not your answer')

  const { data: question } = await db
    .from('questions')
    .select('id, title, author_id, topics(slug), profiles:author_id(email)')
    .eq('id', answer.question_id)
    .single()
  const email = (question?.profiles as { email?: string } | null)?.email
  // a verified professional's answer has its own setting
  const type = !answer.is_anonymous && (answer.profiles as { is_verified_professional?: boolean } | null)?.is_verified_professional
    ? 'professional_answer'
    : 'community_reply'
  if (!question || !email || question.author_id === userId || !(await wantsEmail(question.author_id, type))) return json({ success: true, message: 'No email to notify' })

  await sendAnswerNotificationEmail({
    questionTitle: question.title,
    questionId: question.id,
    topicSlug: (question.topics as { slug?: string } | null)?.slug ?? '',
    answerAuthorName: answer.is_anonymous ? 'Someone' : fullName(answer.profiles as never),
    answerContent: answer.content,
    questionAuthorEmail: email,
    unsubscribe: await unsubscribeUrl(question.author_id, type),
    unsubscribePage: await unsubscribePage(question.author_id, type),
  })
  return json({ success: true })
}))

async function sendAnswerNotificationEmail(data: AnswerNotificationData) {
  // Truncate answer if too long
  const answerPreview = data.answerContent.length > 200 
    ? data.answerContent.substring(0, 200) + '...' 
    : data.answerContent

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
        .answer-box { background: #f0fdf4; padding: 20px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #10b981; }
        .button { display: inline-block; background: #10b981; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Someone Answered Your Question!</h1>
        </div>
        <div class="content">
          <p>Great news!</p>
          
          <p><strong>${esc(data.answerAuthorName)}</strong> has answered your question:</p>
          
          <h3 style="color: #4f46e5; margin: 20px 0 10px;">"${esc(data.questionTitle)}"</h3>
          
          <div class="answer-box">
            <p style="margin: 0; font-style: italic;">${esc(answerPreview)}</p>
          </div>
          
          <p>Click below to view the full answer and continue the conversation:</p>
          
          <a href="https://uniquebrains.org/community/${encodeURIComponent(data.topicSlug)}/question/${encodeURIComponent(data.questionId)}" class="button" style="color: #ffffff !important;">View Answer</a>
          
          <p>Thank you for being part of the UniqueBrains community!</p>
          
          <p>Best regards,</p>
          <p>The UniqueBrains Team</p>
        </div>
        <div class="footer">
          <p>UniqueBrains - Celebrating Neurodiversity in Learning</p>
          <p><a href="https://uniquebrains.org">uniquebrains.org</a></p>
          <p><a href="${esc(data.unsubscribePage)}">Stop these emails</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  return await sendEmail({
    to: data.questionAuthorEmail,
    subject: `New answer to your question: "${data.questionTitle}"`,
    html,
    unsubscribe: data.unsubscribe,
  })
}
