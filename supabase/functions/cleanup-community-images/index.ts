// removes photos no post points to anymore. run hourly by cron
// open to anyone on purpose: it takes no input and only touches leftovers
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  const { data: names, error } = await supabase.rpc('orphaned_photos')
  if (error) return Response.json({ error: error.message }, { status: 500 })
  if (!names.length) return Response.json({ removed: 0 })

  const { error: failed } = await supabase.storage.from('community-images').remove(names)
  if (failed) return Response.json({ error: failed.message }, { status: 500 })
  return Response.json({ removed: names.length })
})
