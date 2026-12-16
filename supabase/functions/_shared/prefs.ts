// emails go out only to people whose notification setting for that type is "email"
import { db } from './guard.ts'

export async function wantsEmail(userId: string, type: string) {
  const { data } = await db.rpc('notification_email_users', { p_users: [userId], p_type: type })
  return (data as string[] | null)?.length === 1
}

export type Recipient = { id: string; email: string }

// active students of a course who want this type by email
export async function studentRecipientsFor(courseId: string, type: string, exclude?: string) {
  const { data, error } = await db
    .from('enrollments')
    .select('student_id, profiles!student_id(email)')
    .eq('course_id', courseId)
    .eq('status', 'active')
  if (error) throw error
  const rows = (data ?? []).filter((e) => e.student_id !== exclude)
  const { data: ids } = await db.rpc('notification_email_users', {
    p_users: rows.map((e) => e.student_id),
    p_type: type,
  })
  const allowed = new Set((ids as string[] | null) ?? [])
  return rows
    .filter((e) => allowed.has(e.student_id))
    .map((e) => ({ id: e.student_id as string, email: (e.profiles as { email?: string } | null)?.email ?? '' }))
    .filter((r) => !!r.email)
}
