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
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png?v=20261222`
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

// Default fallback for unknown categories
const DEFAULT_CATEGORY = { icon: '🌟', label: 'Course', colors: ['#7c3aed', '#6978e1'] }

/**
 * Generate an SVG-based OG image for a category (1200x630)
 * This creates a visually appealing card with the category emoji, 
 * course title, and UniqueBrains branding
 */
function generateCategoryOgSvg(course, categoryInfo) {
  const { icon, colors } = categoryInfo
  // Truncate title for the SVG (max ~60 chars to fit nicely)
  const title = course.title.length > 60 
    ? course.title.substring(0, 57) + '...' 
    : course.title
  
  // Escape XML special characters for SVG
  const safeTitle = title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

  const instructorName = course.profiles
    ? `${course.profiles.first_name || ''} ${course.profiles.last_name || ''}`.trim()
    : 'UniqueBrains Instructor'
  const safeInstructor = instructorName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  const categoryLabel = categoryInfo.label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${colors[0]};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${colors[1]};stop-opacity:1" />
    </linearGradient>
    <linearGradient id="overlay" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#000;stop-opacity:0" />
      <stop offset="100%" style="stop-color:#000;stop-opacity:0.3" />
    </linearGradient>
  </defs>
  
  <!-- Background gradient -->
  <rect width="1200" height="630" fill="url(#bg)" rx="0"/>
  <rect width="1200" height="630" fill="url(#overlay)" rx="0"/>
  
  <!-- Decorative circles -->
  <circle cx="1050" cy="120" r="200" fill="white" opacity="0.08"/>
  <circle cx="150" cy="530" r="150" fill="white" opacity="0.06"/>
  
  <!-- Category emoji (large) -->
  <text x="100" y="220" font-size="120" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${icon}</text>
  
  <!-- Course title -->
  <text x="100" y="340" font-size="48" font-weight="bold" fill="white" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
    ${safeTitle}
  </text>
  
  <!-- Instructor name -->
  <text x="100" y="400" font-size="28" fill="white" opacity="0.9" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
    👨‍🏫 ${safeInstructor}
  </text>
  
  <!-- Category badge -->
  <rect x="100" y="430" width="${categoryLabel.length * 16 + 40}" height="44" rx="22" fill="white" opacity="0.2"/>
  <text x="120" y="460" font-size="22" fill="white" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
    ${icon} ${categoryLabel}
  </text>
  
  <!-- UniqueBrains branding with mascot -->
  <image href="${MASCOT_BASE64}" x="80" y="520" width="80" height="80" opacity="0.95"/>
  <text x="170" y="570" font-size="32" font-weight="bold" fill="white" opacity="0.9" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
    UniqueBrains
  </text>
  <text x="170" y="600" font-size="18" fill="white" opacity="0.7" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
    Where the Neurodiverse Community Connects and Thrives
  </text>
  
  <!-- Free badge (if applicable) -->
  ${course.price === 0 ? `
  <rect x="1020" y="40" width="140" height="50" rx="25" fill="white" opacity="0.95"/>
  <text x="1090" y="73" font-size="24" font-weight="bold" fill="${colors[0]}" text-anchor="middle" font-family="Segoe UI, Roboto, Helvetica, Arial, sans-serif">
    FREE
  </text>` : ''}
</svg>`
}

/**
 * Escape HTML special characters to prevent XSS in meta tags
 */
function escapeHtml(text) {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#039;')
}

/**
 * Truncate description to a reasonable length for OG tags
 */
function truncateDescription(text, maxLength = 200) {
  if (!text) return 'Join this course on UniqueBrains - Where the Neurodiverse Community Connects and Thrives'
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength).replace(/\s+\S*$/, '') + '...'
}

/**
 * Convert SVG content to PNG using sharp
 * Returns the PNG buffer, or null if conversion fails
 */
async function convertSvgToPng(svgContent) {
  try {
    const svgBuffer = Buffer.from(svgContent, 'utf-8')
    const pngBuffer = await sharp(svgBuffer)
      .resize(1200, 630)
      .png({ quality: 90 })
      .toBuffer()
    return pngBuffer
  } catch (error) {
    console.warn(`   ⚠️  SVG-to-PNG conversion failed: ${error.message}`)
    return null
  }
}

/**
 * Get the OG image URL for a course
 * 
 * Priority:
 * 1. Per-course generated PNG (at /images/courses/{courseId}-og.png)
 * 2. Category-specific PNG image (if designer has provided one at /images/categories/{category}.png)
 * 3. Default site thumbnail as fallback
 * 
 * Social media platforms (Facebook, WhatsApp, LinkedIn) require PNG/JPG format.
 */
function getCourseOgImage(course) {
  // Check if per-course PNG exists (generated from SVG)
  const coursePngPath = path.join(DOCS_DIR, 'images', 'courses', `${course.id}-og.png`)
  if (fs.existsSync(coursePngPath)) {
    return `${BASE_URL}/images/courses/${course.id}-og.png`
  }

  const category = course.category || 'default'
  const categoryImagePath = path.join(DOCS_DIR, 'images', 'categories', `${category}.png`)
  
  // Check if a designer-provided category PNG exists
  if (fs.existsSync(categoryImagePath)) {
    return `${BASE_URL}/images/categories/${category}.png`
  }
  
  // Fallback to default thumbnail
  return DEFAULT_IMAGE
}

/**
 * The built index.html with this course's meta tags, plus plain content for crawlers.
 * The app renders over #root.
 */
function generateCourseHtml(course, template) {
  const title = escapeHtml(`${course.title} - UniqueBrains`)
  const description = escapeHtml(truncateDescription(course.description))
  const url = `${BASE_URL}/courses/${course.id}`
  const image = escapeHtml(getCourseOgImage(course))
  const instructorName = course.profiles
    ? `${course.profiles.first_name || ''} ${course.profiles.last_name || ''}`.trim()
    : 'UniqueBrains Instructor'
  const category = (CATEGORY_MAP[course.category] || DEFAULT_CATEGORY).label
  const price = course.price === 0 ? 'Free' : `$${course.price}`

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: truncateDescription(course.description),
    url,
    provider: { '@type': 'Organization', name: 'UniqueBrains', url: BASE_URL },
    instructor: { '@type': 'Person', name: instructorName },
    isAccessibleForFree: course.price === 0,
    offers: { '@type': 'Offer', price: String(course.price || 0), priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  }).replace(/</g, '\\u003c')

  const body = `<main style="max-width: 800px; margin: 0 auto; padding: 2rem;">
        <h1>${title}</h1>
        <p>${description}</p>
        <p>Instructor: ${escapeHtml(instructorName)}</p>
        <p>Price: ${price}</p>
        <p>Category: ${escapeHtml(category)}</p>
      </main>`

  // functions as replacements so a $ in a title stays a $
  const meta = (html, key, value) =>
    html.replace(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*(")`), (_, a, b) => a + value + b)

  let html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, (_, a, b) => a + url + b)
  html = meta(html, 'description', description)
  html = meta(html, 'author', escapeHtml(instructorName))
  for (const p of ['og', 'twitter']) {
    html = meta(html, `${p}:title`, title)
    html = meta(html, `${p}:description`, description)
    html = meta(html, `${p}:url`, url)
    html = meta(html, `${p}:image`, image)
  }
  html = meta(html, 'og:image:alt', title)
  return html
    .replace('</head>', () => `<script type="application/ld+json">${jsonLd}</script>\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
}

/**
 * Fetch all published courses from Supabase
 */
async function fetchPublishedCourses() {
  try {
    const { data, error } = await supabase
      .from('courses')
      .select(`
        id, title, description, category, price,
        course_type, is_self_paced, age_group,
        profiles!instructor_id(first_name:shown_first_name, last_name:shown_last_name)
      `)
      .eq('status', 'published')
      .eq('is_published', true)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching courses:', error)
    return []
  }
}

/**
 * Main function: Pre-render course pages with OG meta tags
 */
async function prerenderCoursePages() {
  console.log('🚀 Pre-rendering course pages with OG meta tags...\n')

  // Ensure output directories exist
  const courseImagesDir = path.join(DOCS_DIR, 'images', 'courses')
  fs.mkdirSync(courseImagesDir, { recursive: true })

  // Also create in public for dev server
  const publicCourseImagesDir = path.join(PUBLIC_DIR, 'images', 'courses')
  fs.mkdirSync(publicCourseImagesDir, { recursive: true })

  // Fetch all published courses
  const courses = await fetchPublishedCourses()
  console.log(`📚 Found ${courses.length} published courses\n`)

  if (courses.length === 0) {
    console.log('⚠️  No published courses found. Skipping pre-rendering.')
    return
  }

  // read before any course file is written
  const template = fs.readFileSync(path.join(DOCS_DIR, 'index.html'), 'utf-8')

  let successCount = 0
  let errorCount = 0

  for (const course of courses) {
    try {
      // Get category info for this course
      const categoryInfo = CATEGORY_MAP[course.category] || DEFAULT_CATEGORY

      // 1. Generate the SVG OG image for this course
      const svgContent = generateCategoryOgSvg(course, categoryInfo)
      const svgFileName = `${course.id}-og.svg`
      const pngFileName = `${course.id}-og.png`
      
      // Write SVG to docs (production) and public (dev)
      fs.writeFileSync(path.join(courseImagesDir, svgFileName), svgContent, 'utf-8')
      fs.writeFileSync(path.join(publicCourseImagesDir, svgFileName), svgContent, 'utf-8')

      // 2. Convert SVG to PNG for social media compatibility
      const pngBuffer = await convertSvgToPng(svgContent)
      if (pngBuffer) {
        fs.writeFileSync(path.join(courseImagesDir, pngFileName), pngBuffer)
        fs.writeFileSync(path.join(publicCourseImagesDir, pngFileName), pngBuffer)
        console.log(`   🖼️  Generated PNG: /images/courses/${pngFileName}`)
      }

      // 3. Create directory for the course HTML
      const courseDir = path.join(DOCS_DIR, 'courses', course.id)
      fs.mkdirSync(courseDir, { recursive: true })

      // 4. Generate and write the HTML file with OG meta tags
      // (must be after PNG generation so getCourseOgImage can find the PNG)
      const html = generateCourseHtml(course, template)
      const filePath = path.join(courseDir, 'index.html')
      fs.writeFileSync(filePath, html, 'utf-8')

      console.log(`   ✅ ${categoryInfo.icon} ${course.title} → /courses/${course.id}/`)
      successCount++
    } catch (error) {
      console.error(`   ❌ Failed: ${course.title} (${course.id}): ${error.message}`)
      errorCount++
    }
  }

  console.log(`\n✅ Pre-rendering complete!`)
  console.log(`   Success: ${successCount} | Failed: ${errorCount}`)
  console.log(`   HTML pages: ${path.join(DOCS_DIR, 'courses/')}`)
  console.log(`   OG images:  ${courseImagesDir}\n`)
}

// Run the pre-renderer
prerenderCoursePages().catch(error => {
  console.error('❌ Error pre-rendering course pages:', error)
  process.exit(1)
})
