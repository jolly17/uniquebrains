import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { db, esc, fullName, handle, HttpError, json, requireUser, sendEmail } from '../_shared/guard.ts'

async function removeUserFolder(bucket: string, userId: string, extraPaths: string[] = []) {
  const paths = new Set(extraPaths.filter((p) => p && !/^https?:\/\//i.test(p)))
  try {
    const { data: files, error: listErr } = await db.storage.from(bucket).list(userId)
    if (listErr) console.error(`Failed to list storage bucket ${bucket} for ${userId}:`, listErr)
    for (const file of files ?? []) {
      if (file.name) paths.add(`${userId}/${file.name}`)
    }
  } catch (err) {
    console.error(`Failed to list storage bucket ${bucket} for ${userId}:`, err)
  }
  if (!paths.size) return
  try {
    const { error: removeErr } = await db.storage.from(bucket).remove([...paths])
    if (removeErr) console.error(`Failed to remove storage files from ${bucket} for ${userId}:`, removeErr)
  } catch (err) {
    console.error(`Failed to remove storage files from ${bucket} for ${userId}:`, err)
  }
}

serve(handle(async (req) => {
  if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed')

  const userId = await requireUser(req)

  const [{ data: authData }, { data: profile }, { data: claims }] = await Promise.all([
    db.auth.admin.getUserById(userId),
    db.from('profiles').select('email, first_name, last_name, full_name, avatar_url').eq('id', userId).maybeSingle(),
    db.from('care_claims').select('proof_url').eq('user_id', userId),
  ])

  const email = authData.user?.email || profile?.email
  const name = fullName(profile)
  const proofPaths = (claims ?? []).map((c) => c.proof_url).filter((p): p is string => !!p)

  // Runs blocker checks, anonymises community/review content, and deletes user records atomically
  const { error: dbError } = await db.rpc('delete_user_data', { target_user_id: userId })
  if (dbError) throw new HttpError(409, dbError.message)

  // Best-effort cleanup of user-uploaded storage files
  await Promise.all([
    removeUserFolder('claim-proofs', userId, proofPaths),
    removeUserFolder('profiles', userId, profile?.avatar_url ? [profile.avatar_url] : []),
    removeUserFolder('public-identity-photos', userId),
  ])

  // Delete the auth user last
  const { error: authError } = await db.auth.admin.deleteUser(userId)
  if (authError) throw new HttpError(500, authError.message)

  if (email) {
    try {
      await sendEmail({
        to: email,
        subject: 'Your UniqueBrains account has been deleted',
        html: `<p>Hi ${esc(name)},</p>
          <p>Your UniqueBrains account and personal data have been permanently deleted.</p>
          <p>Any community posts, replies, or reviews you shared remain visible under "Deleted member" so existing discussions continue to make sense.</p>
          <p>If you didn't request this or have any questions, please reply to this email.</p>`,
      })
    } catch (err) {
      console.error('Failed to send account deletion confirmation email:', err)
    }
  }

  return json({ success: true })
}))
