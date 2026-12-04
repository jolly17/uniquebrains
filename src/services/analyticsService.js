import { supabase } from '../lib/supabase'

function getStartDate(timeRange) {
  const now = new Date()
  
  switch (timeRange) {
    case '7d':
      return new Date(now.setDate(now.getDate() - 7))
    case '30d':
      return new Date(now.setDate(now.getDate() - 30))
    case '90d':
      return new Date(now.setDate(now.getDate() - 90))
    case '1y':
      return new Date(now.setFullYear(now.getFullYear() - 1))
    case 'all':
      return null
    default:
      return new Date(now.setDate(now.getDate() - 30)) // Default to 30 days
  }
}

export function aggregateByDay(data) {
  const aggregated = {}
  
  data.forEach(record => {
    const date = new Date(record.created_at).toISOString().split('T')[0]
    aggregated[date] = (aggregated[date] || 0) + 1
  })
  
  return Object.entries(aggregated)
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
}

export function aggregateByWeek(data) {
  const aggregated = {}
  
  data.forEach(record => {
    const date = new Date(record.created_at)
    // Get the Monday of the week
    const dayOfWeek = date.getDay()
    const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
    const monday = new Date(date.setDate(diff))
    const weekStart = monday.toISOString().split('T')[0]
    
    aggregated[weekStart] = (aggregated[weekStart] || 0) + 1
  })
  
  return Object.entries(aggregated)
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
}

export function calculatePercentageChange(current, previous) {
  if (previous === 0) {
    return current > 0 ? 100 : 0
  }
  return ((current - previous) / previous) * 100
}

export async function fetchUserSignups(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('profiles')
      .select('id, created_at')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching user signups:', error)
      throw new Error(`Failed to fetch user signups: ${error.message}`)
    }
    
    // Aggregate by day or week based on time range
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchUserSignups:', error)
    throw error
  }
}

export async function fetchCoursesCreated(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('courses')
      .select('id, created_at')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching courses created:', error)
      throw new Error(`Failed to fetch courses created: ${error.message}`)
    }
    
    // Aggregate by day or week based on time range
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchCoursesCreated:', error)
    throw error
  }
}

export async function fetchActiveStudents(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('enrollments')
      .select('student_id, created_at')
      .eq('status', 'active')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching active students:', error)
      throw new Error(`Failed to fetch active students: ${error.message}`)
    }
    
    // Aggregate by day or week based on time range
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchActiveStudents:', error)
    throw error
  }
}

export async function fetchCommunityQuestions(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('questions')
      .select('id, created_at')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching community questions:', error)
      throw new Error(`Failed to fetch community questions: ${error.message}`)
    }
    
    // Aggregate by day or week based on time range
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchCommunityQuestions:', error)
    throw error
  }
}

export async function fetchEnrollmentsOverTime(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('enrollments')
      .select('id, created_at')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching enrollments:', error)
      throw new Error(`Failed to fetch enrollments: ${error.message}`)
    }
    
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchEnrollmentsOverTime:', error)
    throw error
  }
}

export async function fetchCareResourcesOverTime(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('care_resources')
      .select('id, created_at')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching care resources:', error)
      throw new Error(`Failed to fetch care resources: ${error.message}`)
    }
    
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchCareResourcesOverTime:', error)
    throw error
  }
}

export async function fetchCommunityAnswers(timeRange) {
  try {
    const startDate = getStartDate(timeRange)
    
    let query = supabase
      .from('answers')
      .select('id, created_at')
      .order('created_at', { ascending: true })
    
    if (startDate) {
      query = query.gte('created_at', startDate.toISOString())
    }
    
    const { data, error } = await query
    
    if (error) {
      console.error('Error fetching community answers:', error)
      throw new Error(`Failed to fetch community answers: ${error.message}`)
    }
    
    // Aggregate by day or week based on time range
    if (timeRange === '1y' || timeRange === 'all') {
      return aggregateByWeek(data || [])
    } else {
      return aggregateByDay(data || [])
    }
  } catch (error) {
    console.error('Error in fetchCommunityAnswers:', error)
    throw error
  }
}
