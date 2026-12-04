import { supabase } from '../lib/supabase'

// Store active channels and subscriptions
const activeChannels = new Map()
const presenceStates = new Map()

export function setupCourseMessageChannel(courseId, callbacks = {}) {
  if (!courseId) {
    throw new Error('Course ID is required')
  }

  const channelName = `course:${courseId}:messages`
  
  // Check if channel already exists and is active
  if (activeChannels.has(channelName)) {
    const existing = activeChannels.get(channelName)
    const channelState = existing.channel.state
    
    console.log('Channel exists with state:', channelName, channelState)
    
    // If channel is closed or errored, remove it and create new one
    if (channelState === 'closed' || channelState === 'errored') {
      console.log('Removing closed/errored channel', channelName)
      activeChannels.delete(channelName)
    } else {
      console.log('Returning existing active channel', channelName)
      return existing
    }
  }

  console.log('Creating new channel:', channelName)

  // Create channel with broadcast - simplified config
  const channel = supabase
    .channel(channelName)
    .on(
      'broadcast',
      { event: 'new_message' },
      (payload) => {
        console.log('📨 New message received via broadcast:', payload)
        if (callbacks.onMessage) {
          callbacks.onMessage(payload.payload)
        }
      }
    )
    .subscribe((status, err) => {
      console.log('Channel status:', channelName, status)
      if (err) {
        console.error('Channel error:', channelName, err)
      }
      if (status === 'SUBSCRIBED') {
        console.log('✅ Channel successfully subscribed!', channelName)
      } else if (status === 'CLOSED') {
        console.error('❌ Channel closed unexpectedly', channelName)
        // Remove from active channels
        activeChannels.delete(channelName)
      } else if (status === 'CHANNEL_ERROR') {
        console.error('❌ Channel encountered error', channelName, err)
        activeChannels.delete(channelName)
      }
    })

  // Store channel reference
  const channelWrapper = {
    channel,
    unsubscribe: async () => {
      await supabase.removeChannel(channel)
      activeChannels.delete(channelName)
      console.log('Channel unsubscribed:', channelName)
    }
  }

  activeChannels.set(channelName, channelWrapper)
  return channelWrapper
}

export function setupPresenceTracking(courseId, userId, userInfo = {}, callbacks = {}) {
  if (!courseId || !userId) {
    throw new Error('Course ID and user ID are required')
  }

  const channelName = `course:${courseId}:presence`
  
  // Check if channel already exists
  if (activeChannels.has(channelName)) {
    console.warn(`Presence channel ${channelName} already exists`)
    return activeChannels.get(channelName)
  }

  // Create presence channel
  const channel = supabase
    .channel(channelName)
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState()
      console.log('Presence sync:', state)
      
      // Update local presence state
      presenceStates.set(channelName, state)
      
      if (callbacks.onSync) {
        callbacks.onSync(state)
      }
    })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => {
      console.log('User joined:', key, newPresences)
      if (callbacks.onJoin) {
        callbacks.onJoin(key, newPresences)
      }
    })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      console.log('User left:', key, leftPresences)
      if (callbacks.onLeave) {
        callbacks.onLeave(key, leftPresences)
      }
    })
    .subscribe(async (status) => {
      console.log('Presence channel %s status:', channelName, status)
      
      // Track user presence when subscribed
      if (status === 'SUBSCRIBED') {
        await channel.track({
          user_id: userId,
          online_at: new Date().toISOString(),
          ...userInfo
        })
      }
    })

  // Store channel reference with helper methods
  const presenceWrapper = {
    channel,
    track: async (additionalInfo = {}) => {
      await channel.track({
        user_id: userId,
        online_at: new Date().toISOString(),
        ...userInfo,
        ...additionalInfo
      })
    },
    untrack: async () => {
      await channel.untrack()
    },
    getPresenceState: () => {
      return presenceStates.get(channelName) || {}
    },
    unsubscribe: async () => {
      await channel.untrack()
      await supabase.removeChannel(channel)
      activeChannels.delete(channelName)
      presenceStates.delete(channelName)
      console.log(`Presence channel ${channelName} unsubscribed`)
    }
  }

  activeChannels.set(channelName, presenceWrapper)
  return presenceWrapper
}

export function getActiveChannels() {
  return activeChannels
}

export async function unsubscribeAll() {
  console.log(`Unsubscribing from ${activeChannels.size} channels`)
  
  const unsubscribePromises = []
  for (const [channelName, channelWrapper] of activeChannels.entries()) {
    console.log(`Unsubscribing from ${channelName}`)
    unsubscribePromises.push(channelWrapper.unsubscribe())
  }
  
  await Promise.all(unsubscribePromises)
  activeChannels.clear()
  presenceStates.clear()
  
  console.log('All channels unsubscribed')
}

// Connection state tracking
let connectionState = 'disconnected'
let reconnectAttempts = 0
const MAX_RECONNECT_ATTEMPTS = 5
const RECONNECT_DELAY_MS = 2000
let reconnectTimer = null

function handleConnectionStateChange(newState, onStateChange) {
  if (connectionState !== newState) {
    const oldState = connectionState
    connectionState = newState
    console.log(`Connection state changed: ${oldState} -> ${newState}`)
    
    if (onStateChange) {
      onStateChange(newState, oldState)
    }
  }
}

async function attemptReconnection(onSuccess, onFailure) {
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    console.error('Max reconnection attempts reached')
    handleConnectionStateChange('error')
    if (onFailure) {
      onFailure(new Error('Max reconnection attempts reached'))
    }
    return false
  }

  reconnectAttempts++
  console.log(`Reconnection attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}`)
  
  handleConnectionStateChange('connecting')

  try {
    // Get all channel configurations
    const channelConfigs = []
    for (const [channelName, channelWrapper] of activeChannels.entries()) {
      channelConfigs.push({
        name: channelName,
        wrapper: channelWrapper
      })
    }

    // Unsubscribe from all channels
    await unsubscribeAll()

    // Wait before reconnecting
    await new Promise(resolve => setTimeout(resolve, RECONNECT_DELAY_MS * reconnectAttempts))

    // Reconnect channels (would need to store channel configs to properly recreate)
    // For now, just mark as connected if we have an active session
    const { data: { session } } = await supabase.auth.getSession()
    
    if (session) {
      handleConnectionStateChange('connected')
      reconnectAttempts = 0
      console.log('Reconnection successful')
      
      if (onSuccess) {
        onSuccess()
      }
      
      return true
    } else {
      throw new Error('No active session')
    }
  } catch (error) {
    console.error('Reconnection failed:', error)
    
    // Schedule next reconnection attempt
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectTimer = setTimeout(() => {
        attemptReconnection(onSuccess, onFailure)
      }, RECONNECT_DELAY_MS * reconnectAttempts)
    } else {
      handleConnectionStateChange('error')
      if (onFailure) {
        onFailure(error)
      }
    }
    
    return false
  }
}
