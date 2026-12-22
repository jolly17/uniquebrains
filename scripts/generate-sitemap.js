import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { milestones } from './milestones.js'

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

// Static pages with their priorities and change frequencies
const staticPages = [
  { url: '/', priority: '1.0', changefreq: 'daily' },
  { url: '/courses', priority: '0.9', changefreq: 'daily' },
  { url: '/community', priority: '0.8', changefreq: 'daily' },
  { url: '/content', priority: '0.8', changefreq: 'weekly' },
  { url: '/content/neurodiversity', priority: '0.7', changefreq: 'monthly' },
  { url: '/content/sensory-differences', priority: '0.7', changefreq: 'monthly' },
  { url: '/content/hygiene-guide', priority: '0.7', changefreq: 'monthly' },
  { url: '/teach', priority: '0.6', changefreq: 'monthly' },
  { url: '/professionals', priority: '0.7', changefreq: 'monthly' },
  { url: '/care', priority: '0.8', changefreq: 'weekly' },
  ...milestones.map(m => ({ url: `/care/${m.id}`, priority: '0.7', changefreq: 'weekly' })),
  { url: '/privacy-policy', priority: '0.3', changefreq: 'yearly' },
  { url: '/terms-of-service', priority: '0.3', changefreq: 'yearly' },
  { url: '/verification', priority: '0.3', changefreq: 'yearly' }
]

function formatDate(date) {
  return date.toISOString().split('T')[0]
}

const escapeXml = value => String(value).replace(/[<>&"']/g, char => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
})[char])

function generateUrlEntry(url, lastmod, changefreq, priority) {
  return `  <url>
    <loc>${escapeXml(`${BASE_URL}${url}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
}

async function fetchCourses() {
  const { data, error } = await supabase
    .from('courses')
    .select('id, updated_at')
    .eq('status', 'published')
    .eq('is_published', true)
    .order('updated_at', { ascending: false })
  if (error) throw error
  return data || []
}

async function fetchInstructors() {
  const [coursesRes, prosRes] = await Promise.all([
    supabase
      .from('courses')
      .select('instructor_id, updated_at')
      .eq('status', 'published')
      .eq('is_published', true)
      .order('updated_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, updated_at')
      .eq('is_verified_professional', true)
      .order('updated_at', { ascending: false }),
  ])
  if (coursesRes.error) throw coursesRes.error
  if (prosRes.error) throw prosRes.error

  // keep each instructor or verified professional once with their newest update
  const teachers = new Map()
  const add = (id, updatedAt) => {
    if (!id) return
    const prev = teachers.get(id)
    if (!teachers.has(id) || (updatedAt && (!prev || new Date(updatedAt) > new Date(prev)))) {
      teachers.set(id, updatedAt)
    }
  }
  for (const c of coursesRes.data || []) add(c.instructor_id, c.updated_at)
  for (const p of prosRes.data || []) add(p.id, p.updated_at)
  return [...teachers].map(([id, updated_at]) => ({ id, updated_at }))
}

const CARE_PAGE_SIZE = 1000
const MAX_CARE_RESOURCES = 5000

async function fetchCareResources() {
  const rows = []
  for (let from = 0; from < MAX_CARE_RESOURCES; from += CARE_PAGE_SIZE) {
    const to = Math.min(from + CARE_PAGE_SIZE, MAX_CARE_RESOURCES) - 1
    const { data, error } = await supabase
      .from('care_resources')
      .select('id, milestone, updated_at')
      .eq('status', 'published')
      .order('updated_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to)
    if (error) throw error
    rows.push(...(data || []))
    if ((data?.length || 0) < CARE_PAGE_SIZE) break
  }
  return rows
}

async function fetchTopics() {
  const { data, error } = await supabase
    .from('topics')
    .select('slug, updated_at')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return data || []
}

async function fetchQuestions() {
  const { data, error } = await supabase
    .from('questions')
    .select('id, topic_id, updated_at, topics!inner(slug)')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return data || []
}

async function generateSitemap() {
  console.log('🚀 Generating dynamic sitemap...')

  const today = formatDate(new Date())
  let urls = []

  // Add static pages
  console.log('📄 Adding static pages...')
  staticPages.forEach(page => {
    urls.push(generateUrlEntry(page.url, today, page.changefreq, page.priority))
  })

  // Fetch and add courses
  console.log('📚 Fetching courses...')
  const courses = await fetchCourses()
  console.log(`   Found ${courses.length} courses`)
  courses.forEach(course => {
    const lastmod = course.updated_at ? formatDate(new Date(course.updated_at)) : today
    urls.push(generateUrlEntry(`/courses/${course.id}`, lastmod, 'weekly', '0.8'))
  })

  // Fetch and add instructors
  console.log('👨‍🏫 Fetching instructors...')
  const instructors = await fetchInstructors()
  console.log(`   Found ${instructors.length} instructors`)
  instructors.forEach(instructor => {
    const lastmod = instructor.updated_at ? formatDate(new Date(instructor.updated_at)) : today
    urls.push(generateUrlEntry(`/instructor/${instructor.id}`, lastmod, 'weekly', '0.7'))
  })

  // Fetch and add community topics
  console.log('💬 Fetching community topics...')
  const topics = await fetchTopics()
  console.log(`   Found ${topics.length} topics`)
  topics.forEach(topic => {
    const lastmod = topic.updated_at ? formatDate(new Date(topic.updated_at)) : today
    urls.push(generateUrlEntry(`/community/${topic.slug}`, lastmod, 'daily', '0.7'))
  })

  // Fetch and add community questions
  console.log('❓ Fetching community questions...')
  const questions = await fetchQuestions()
  console.log(`   Found ${questions.length} questions`)
  questions.forEach(question => {
    const topicSlug = question.topics?.slug
    if (topicSlug) {
      const lastmod = question.updated_at ? formatDate(new Date(question.updated_at)) : today
      urls.push(generateUrlEntry(`/community/${topicSlug}/question/${question.id}`, lastmod, 'weekly', '0.6'))
    }
  })

  // Fetch and add care resources
  console.log('🏥 Fetching care resources...')
  const careResources = await fetchCareResources()
  console.log(`   Found ${careResources.length} care resources`)
  careResources.forEach(resource => {
    if (resource.milestone && resource.id) {
      const lastmod = resource.updated_at ? formatDate(new Date(resource.updated_at)) : today
      urls.push(generateUrlEntry(`/care/${resource.milestone}/${resource.id}`, lastmod, 'weekly', '0.7'))
    }
  })

  // Generate XML
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`

  // public/ is copied into docs/ by vite, so write both to keep them in step
  const sitemapPath = path.join(__dirname, '../public/sitemap.xml')
  fs.writeFileSync(sitemapPath, sitemap, 'utf8')
  fs.mkdirSync(path.join(__dirname, '../docs'), { recursive: true })
  fs.writeFileSync(path.join(__dirname, '../docs/sitemap.xml'), sitemap, 'utf8')

  console.log(`✅ Sitemap generated successfully!`)
  console.log(`   Total URLs: ${urls.length}`)
  console.log(`   Location: ${sitemapPath}`)
}

// Run the generator
generateSitemap().catch(error => {
  console.error('❌ Error generating sitemap:', error)
  process.exit(1)
})
