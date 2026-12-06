#!/usr/bin/env node
// Upserts scripts/data/benefit-sources.*.json into benefit_sources.
// Usage: node scripts/seed-benefit-sources.js [uk|in]

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { readFileSync } from 'fs'

dotenv.config()

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Need VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const region = process.argv[2] || 'uk'
const rows = JSON.parse(readFileSync(new URL(`./data/benefit-sources.${region}.json`, import.meta.url)))
const supabase = createClient(url, key, { auth: { persistSession: false } })

const { error } = await supabase.from('benefit_sources').upsert(rows, { onConflict: 'url' })
if (error) {
  console.error(error.message)
  process.exit(1)
}
console.log(`Upserted ${rows.length} sources (${region})`)
