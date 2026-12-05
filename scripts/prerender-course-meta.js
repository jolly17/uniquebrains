import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import sharp from 'sharp'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load environment variables
dotenv.config()

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Supabase credentials not found in environment variables')
  console.error('Make sure .env file exists with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

const BASE_URL = 'https://uniquebrains.org'
const DEFAULT_IMAGE = `${BASE_URL}/uniquebrains-thumbnail.png.png`
const DOCS_DIR = path.join(__dirname, '../docs')
const PUBLIC_DIR = path.join(__dirname, '../public')

// Read mascot image and convert to base64 data URI for embedding in SVG
const MASCOT_PATH = path.join(PUBLIC_DIR, 'Uniquebrains-mascot.png')
const MASCOT_BASE64 = fs.existsSync(MASCOT_PATH)
  ? `data:image/png;base64,${fs.readFileSync(MASCOT_PATH).toString('base64')}`
  : `${BASE_URL}/Uniquebrains-mascot.png`

// categories come from the same file the app uses
const CATEGORY_MAP = Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/categories.json'), 'utf-8')).map(
    (c) => [c.value, { icon: c.icon, label: c.label, colors: c.ogColors }],
  ),
)

// Run the pre-renderer
prerenderCoursePages().catch(error => {
  console.error('❌ Error pre-rendering course pages:', error)
  process.exit(1)
})
