// run: UNSUBSCRIBE_SECRET=x SUPABASE_URL=http://x SUPABASE_SERVICE_ROLE_KEY=x deno test --allow-env supabase/functions/_shared/unsub.test.ts
import { assertEquals } from 'https://deno.land/std@0.168.0/testing/asserts.ts'

Deno.env.set('UNSUBSCRIBE_SECRET', 'test-secret')
Deno.env.set('SUPABASE_URL', 'http://localhost')
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'x')
const { readToken, unsubscribeToken } = await import('./unsub.ts')

Deno.test('a good token reads back', async () => {
  const token = await unsubscribeToken('user-1', 'digest')
  assertEquals(await readToken(token), { userId: 'user-1', type: 'digest' })
})

Deno.test('a changed type or signature is refused', async () => {
  const [id, , sig] = (await unsubscribeToken('user-1', 'digest')).split('.')
  assertEquals(await readToken(`${id}.chat_message.${sig}`), null)
  assertEquals(await readToken(`${id}.digest.${sig}x`), null)
  assertEquals(await readToken('nonsense'), null)
})
