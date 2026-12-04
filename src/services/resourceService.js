import { supabase } from '../lib/supabase'

export async function createResource(courseId, resourceData, instructorId) {
  if (!courseId || !instructorId) {
    throw new Error('Course ID and instructor ID are required')
  }

  try {
    // Verify instructor owns the course
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('instructor_id, title')
      .eq('id', courseId)
      .single()

    if (courseError) {
      throw new Error(`Course not found: ${courseError.message}`)
    }

    if (course.instructor_id !== instructorId) {
      throw new Error('Unauthorized: You can only add resources to your own courses')
    }

    // Validate required fields
    if (!resourceData.title) {
      throw new Error('Resource title is required')
    }

    if (!resourceData.resource_type || !['file', 'link'].includes(resourceData.resource_type)) {
      throw new Error('Resource type must be either "file" or "link"')
    }

    if (resourceData.resource_type === 'file' && !resourceData.file_url) {
      throw new Error('File URL is required for file resources')
    }

    if (resourceData.resource_type === 'link' && !resourceData.link_url) {
      throw new Error('Link URL is required for link resources')
    }

    // Validate URLs
    if (resourceData.link_url && !isValidUrl(resourceData.link_url)) {
      throw new Error('Invalid link URL')
    }

    // Prepare resource data
    const dbResourceData = {
      course_id: courseId,
      title: resourceData.title.trim(),
      description: resourceData.description?.trim() || '',
      resource_type: resourceData.resource_type,
      file_url: resourceData.file_url || null,
      link_url: resourceData.link_url || null,
      file_size: resourceData.file_size || null,
      file_type: resourceData.file_type || null,
      is_public: resourceData.is_public || false
    }

    const { data: resource, error: resourceError } = await supabase
      .from('resources')
      .insert([dbResourceData])
      .select()
      .single()

    if (resourceError) {
      console.error('Error creating resource:', resourceError)
      throw new Error(`Failed to create resource: ${resourceError.message}`)
    }

    return resource
  } catch (error) {
    console.error('Error in createResource:', error)
    throw error
  }
}

function isValidUrl(url) {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}