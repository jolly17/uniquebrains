// emails go out only to people whose notification setting for that type is "email"
import { db } from './guard.ts'

export async function wantsEmail(userId: string, type: string) {
  const { data } = await db.rpc('notification_email_users', { p_users: [userId], p_type: type })
  return (data as string[] | null)?.length === 1
}

export type Recipient = { id: string; email: string }

// active students of a course, or just the one a one to one session is for
export async function studentsOf(courseId: string, only?: string | null, exclude?: string) {
  let query = db
    .from('enrollments')
    .select('student_id, profiles!student_id(email)')
    .eq('course_id', courseId)
    .eq('status', 'active')
  if (only) query = query.eq('student_id', only)
  const { data, error } = await query
  if (error) throw error
  return (data ?? [])
    .filter((e) => e.student_id !== exclude)
    .map((e) => ({ id: e.student_id as string, email: (e.profiles as { email?: string } | null)?.email ?? '' }))
    .filter((r) => !!r.email)
}

// active students of a course who want this type by email
export async function studentRecipientsFor(courseId: string, type: string, exclude?: string) {
  return wantingEmail(await studentsOf(courseId, null, exclude), type)
}

// of these people, the ones who want an email for this type
export async function wantingEmail<T extends { id: string }>(people: T[], type: string) {
  if (!people.length) return []
  const { data } = await db.rpc('notification_email_users', { p_users: people.map((p) => p.id), p_type: type })
  const ids = new Set((data as string[] | null) ?? [])
  return people.filter((p) => ids.has(p.id))
}

// the bell line, notify() skips anyone who switched the type off
export async function ring(userId: string, type: string, title: string, body: string, link: string) {
  const { error } = await db.rpc('notify', { p_user: userId, p_type: type, p_title: title, p_body: body, p_link: link })
  if (error) console.error('Bell failed:', error)
}
