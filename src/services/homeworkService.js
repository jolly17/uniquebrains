import { supabase } from '../lib/supabase'

export async function createHomework(courseId, homeworkData, instructorId) {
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
      throw new Error('Unauthorized: You can only create homework for your own courses')
    }

    // Validate required fields
    if (!homeworkData.title || !homeworkData.description) {
      throw new Error('Title and description are required')
    }

    // Prepare homework data
    const dbHomeworkData = {
      course_id: courseId,
      title: homeworkData.title.trim(),
      description: homeworkData.description.trim(),
      due_date: homeworkData.due_date ? new Date(homeworkData.due_date).toISOString() : null,
      points: homeworkData.points || 100,
      submission_type: homeworkData.submission_type || 'text', // text, file, checkmark
      is_published: homeworkData.is_published || false,
      attachments: homeworkData.attachments || null
    }

    const { data: homework, error: homeworkError } = await supabase
      .from('homework')
      .insert([dbHomeworkData])
      .select()
      .single()

    if (homeworkError) {
      console.error('Error creating homework:', homeworkError)
      throw new Error(`Failed to create homework: ${homeworkError.message}`)
    }

    return homework
  } catch (error) {
    console.error('Error in createHomework:', error)
    throw error
  }
}