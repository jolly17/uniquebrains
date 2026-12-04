import { supabase } from '../lib/supabase'
import { getActiveChannels } from './realtimeService'

// Get reference to active channels
const activeChannels = getActiveChannels()

export async function sendMessage(courseId, messageData, senderId) {
  if (!courseId || !senderId) {
    throw new Error('Course ID and sender ID are required')
  }

  try {
    // Verify user has access to this course
    const hasAccess = await checkCourseAccess(courseId, senderId)
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this course')
    }

    // Validate message content
    if (!messageData.content || messageData.content.trim().length === 0) {
      throw new Error('Message content is required')
    }

    if (messageData.content.length > 2000) {
      throw new Error('Message content must be less than 2000 characters')
    }

    // Prepare message data
    const dbMessageData = {
      course_id: courseId,
      sender_id: senderId,
      content: messageData.content.trim(),
      recipient_id: messageData.recipient_id || null, // For one-on-one messages
      is_announcement: messageData.is_announcement || false,
      attachment_url: messageData.attachment_url || null
    }

    // For one-on-one courses, validate recipient
    if (messageData.recipient_id) {
      const hasRecipientAccess = await checkCourseAccess(courseId, messageData.recipient_id)
      if (!hasRecipientAccess) {
        throw new Error('Recipient does not have access to this course')
      }
    }

    // Insert message to database
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .insert([dbMessageData])
      .select(`
        *,
        profiles!sender_id(id, full_name, avatar_url, role)
      `)
      .single()

    if (messageError) {
      console.error('Error sending message:', messageError)
      throw new Error(`Failed to send message: ${messageError.message}`)
    }

    // Broadcast message via Realtime Broadcast (doesn't require replication)
    console.log('📡 Broadcasting message to channel:', `course:${courseId}:messages`)
    console.log('📡 Message payload:', message)
    await broadcastMessageToChannel(courseId, 'new_message', message)
    console.log('📡 Broadcast complete')
    
    // Send email notifications to course participants (don't wait for it)
    // For all group messages (both instructor and student messages)
    if (!messageData.recipient_id) {
      sendChatNotificationEmails(courseId, message).catch(error => {
        console.error('Failed to send chat notification emails:', error)
        // Don't throw - message is already sent
      })
    }
    
    return message
  } catch (error) {
    console.error('Error in sendMessage:', error)
    throw error
  }
}

async function sendChatNotificationEmails(courseId, message) {
  try {
    // Get course details including instructor
    const { data: course } = await supabase
      .from('courses')
      .select('title, instructor_id, profiles!instructor_id(email, full_name)')
      .eq('id', courseId)
      .single()

    if (!course) return

    const recipientEmails = []

    // If sender is a student, notify the instructor
    if (message.profiles.role !== 'instructor' && course.profiles?.email) {
      recipientEmails.push(course.profiles.email)
    }

    // Get all enrolled students' emails (excluding the sender)
    const { data: enrollments } = await supabase
      .from('enrollments')
      .select(`
        student_id,
        profiles!student_id(email)
      `)
      .eq('course_id', courseId)
      .eq('status', 'active')
      .neq('student_id', message.sender_id) // Don't send to sender

    const studentEmails = enrollments
      ?.map(e => e.profiles?.email)
      .filter(email => email) || []

    recipientEmails.push(...studentEmails)

    if (recipientEmails.length === 0) return

    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token

    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-chat-notification-email`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || import.meta.env.VITE_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          senderName: message.profiles.full_name,
          messageContent: message.content,
          courseTitle: course.title,
          courseId: courseId,
          recipientEmails: recipientEmails,
          isInstructor: message.profiles.role === 'instructor'
        })
      }
    )

    if (!response.ok) {
      const error = await response.json()
      throw new Error(`Email function error: ${JSON.stringify(error)}`)
    }

    console.log('Chat notification emails sent successfully')
  } catch (error) {
    console.error('Error sending chat notification emails:', error)
    throw error
  }
}

async function broadcastMessageToChannel(courseId, eventType, payload) {
  try {
    const channelName = `course:${courseId}:messages`
    
    console.log('Looking for existing channel:', channelName)
    console.log('Active channels:', Array.from(activeChannels.keys()))
    
    // Check if channel exists in active channels
    const existingChannel = activeChannels.get(channelName)
    
    if (existingChannel && existingChannel.channel) {
      // Use existing channel
      console.log('Using existing channel for broadcast, state:', existingChannel.channel.state)
      
      const result = await existingChannel.channel.send({
        type: 'broadcast',
        event: eventType,
        payload: payload
      })
      
      console.log('Broadcast result:', result)
    } else {
      // No existing channel - try to get all channels from supabase
      console.log('No existing channel found in activeChannels')
      const allChannels = supabase.getChannels()
      console.log('All Supabase channels:', allChannels.map(c => c.topic))
      
      // Find matching channel - Supabase adds "realtime:" prefix
      const matchingChannel = allChannels.find(c => 
        c.topic === channelName || c.topic === `realtime:${channelName}`
      )
      
      if (matchingChannel) {
        console.log('Found matching channel in Supabase, using it')
        const result = await matchingChannel.send({
          type: 'broadcast',
          event: eventType,
          payload: payload
        })
        console.log('Broadcast result:', result)
      } else {
        console.warn('No channel found - message saved but not broadcast')
      }
    }
    
    console.log('Broadcast sent successfully')
  } catch (error) {
    console.error('Error broadcasting message:', error)
    // Don't throw - message is already saved to DB
  }
}

export async function getCourseMessages(courseId, userId, limit = 50, before = null) {
  if (!courseId || !userId) {
    throw new Error('Course ID and user ID are required')
  }

  try {
    // Verify user has access to this course
    const hasAccess = await checkCourseAccess(courseId, userId)
    if (!hasAccess) {
      throw new Error('Unauthorized: You do not have access to this course')
    }

    let query = supabase
      .from('messages')
      .select(`
        *,
        profiles!sender_id(id, full_name, avatar_url, role)
      `)
      .eq('course_id', courseId)
      .is('recipient_id', null) // Only group messages (no recipient)
      .order('created_at', { ascending: false })
      .limit(limit)

    // Add pagination if before timestamp is provided
    if (before) {
      query = query.lt('created_at', before)
    }

    const { data: messages, error } = await query

    if (error) {
      console.error('Error fetching messages:', error)
      throw new Error(`Failed to fetch messages: ${error.message}`)
    }

    // Return in chronological order (oldest first)
    return (messages || []).reverse()
  } catch (error) {
    console.error('Error in getCourseMessages:', error)
    throw error
  }
}

export async function getConversation(courseId, userId, otherUserId, limit = 50, before = null) {
  if (!courseId || !userId || !otherUserId) {
    throw new Error('Course ID, user ID, and other user ID are required')
  }

  try {
    // Verify both users have access to this course
    const userAccess = await checkCourseAccess(courseId, userId)
    const otherUserAccess = await checkCourseAccess(courseId, otherUserId)
    
    if (!userAccess || !otherUserAccess) {
      throw new Error('Unauthorized: One or both users do not have access to this course')
    }

    let query = supabase
      .from('messages')
      .select(`
        *,
        profiles!sender_id(id, full_name, avatar_url, role)
      `)
      .eq('course_id', courseId)
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},recipient_id.eq.${userId})`)
      .order('created_at', { ascending: false })
      .limit(limit)

    // Add pagination if before timestamp is provided
    if (before) {
      query = query.lt('created_at', before)
    }

    const { data: messages, error } = await query

    if (error) {
      console.error('Error fetching conversation:', error)
      throw new Error(`Failed to fetch conversation: ${error.message}`)
    }

    // Return in chronological order (oldest first)
    return (messages || []).reverse()
  } catch (error) {
    console.error('Error in getConversation:', error)
    throw error
  }
}

export async function getConversationThreads(courseId, instructorId) {
  if (!courseId || !instructorId) {
    throw new Error('Course ID and instructor ID are required')
  }

  try {
    // Verify instructor owns the course
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('instructor_id, course_type')
      .eq('id', courseId)
      .single()

    if (courseError) {
      throw new Error(`Course not found: ${courseError.message}`)
    }

    if (course.instructor_id !== instructorId) {
      throw new Error('Unauthorized: You can only view conversations for your own courses')
    }

    // Get all enrolled students
    const { data: enrollments, error: enrollmentError } = await supabase
      .from('enrollments')
      .select(`
        student_id,
        profiles!student_id(id, full_name, avatar_url)
      `)
      .eq('course_id', courseId)
      .eq('status', 'active')

    if (enrollmentError) {
      console.error('Error fetching enrollments:', enrollmentError)
      throw new Error(`Failed to fetch enrollments: ${enrollmentError.message}`)
    }

    console.log('📋 Fetched enrollments for threads:', enrollments)

    // Get last message for each student
    const threads = []
    for (const enrollment of enrollments || []) {
      const studentData = enrollment.profiles
      const studentId = enrollment.student_id

      // Skip if we couldn't get student data
      if (!studentData || !studentId) {
        console.warn('⚠️ Skipping enrollment with missing student data:', enrollment)
        continue
      }

      // Get the most recent message between instructor and this student
      const { data: lastMessage, error: messageError } = await supabase
        .from('messages')
        .select(`
          *,
          profiles!sender_id(id, full_name, avatar_url, role)
        `)
        .eq('course_id', courseId)
        .or(`and(sender_id.eq.${instructorId},recipient_id.eq.${studentId}),and(sender_id.eq.${studentId},recipient_id.eq.${instructorId})`)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      threads.push({
        student: studentData,
        lastMessage: messageError ? null : lastMessage,
        unreadCount: 0 // TODO: Implement unread count tracking
      })
    }

    // Sort by last message timestamp (most recent first)
    threads.sort((a, b) => {
      if (!a.lastMessage && !b.lastMessage) return 0
      if (!a.lastMessage) return 1
      if (!b.lastMessage) return -1
      return new Date(b.lastMessage.created_at) - new Date(a.lastMessage.created_at)
    })

    return threads
  } catch (error) {
    console.error('Error in getConversationThreads:', error)
    throw error
  }
}

async function checkCourseAccess(courseId, userId) {
  try {
    console.log('Checking course access:', { courseId, userId })
    
    // Check if user is the instructor
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('instructor_id')
      .eq('id', courseId)
      .single()

    console.log('Course query result:', { course, courseError })

    if (courseError) {
      console.error('Course not found or error:', courseError)
      return false
    }

    if (course.instructor_id === userId) {
      console.log('User is the instructor - access granted')
      return true
    }

    // Check if user is enrolled as a student
    const { data: directEnrollment } = await supabase
      .from('enrollments')
      .select('id')
      .eq('course_id', courseId)
      .eq('student_id', userId)
      .single()

    if (directEnrollment) {
      console.log('User is enrolled as student - access granted')
      return true
    }

    const hasAccess = false
    console.log('Access check result:', hasAccess)
    return hasAccess
  } catch (error) {
    console.error('Error checking course access:', error)
    return false
  }
}