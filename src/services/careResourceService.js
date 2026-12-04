import { supabase } from '../lib/supabase'
import { handleSupabaseError } from '../lib/errorHandler'
import { geocodeAddress } from '../lib/geocoding'

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 3959 // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

async function getResourcesFallback({
  milestone,
  latitude,
  longitude,
  radiusMiles,
  tags,
  verifiedOnly,
  limit,
  offset
}) {
  try {
    let query = supabase
      .from('care_resources')
      .select('*')
      .eq('milestone', milestone)

    // Apply tag filter if provided
    if (tags.length > 0) {
      query = query.contains('tags', tags)
    }

    // Apply verified filter
    if (verifiedOnly) {
      query = query.eq('verified', true)
    }

    // Apply pagination
    query = query
      .range(offset, offset + limit - 1)
      .order('name', { ascending: true })

    const { data, error } = await query

    if (error) {
      throw handleSupabaseError(error, {
        operation: 'getResourcesByMilestoneAndLocation',
        table: 'care_resources',
      })
    }

    // Transform to include coordinates object from lat/lng columns
    let resources = (data || []).map(resource => {
      return {
        ...resource,
        coordinates: resource.lat && resource.lng 
          ? { lat: resource.lat, lng: resource.lng }
          : null
      }
    })

    // Apply location filter client-side if coordinates provided
    if (latitude && longitude) {
      resources = resources.filter(resource => {
        if (!resource.coordinates) return false
        
        // Calculate distance using Haversine formula
        const distance = calculateDistance(
          latitude,
          longitude,
          resource.coordinates.lat,
          resource.coordinates.lng
        )
        
        // Add distance to resource
        resource.distance = distance
        
        // Filter by radius
        return distance <= radiusMiles
      })
      
      // Sort by distance
      resources.sort((a, b) => (a.distance || 0) - (b.distance || 0))
    }

    return resources
  } catch (error) {
    console.error('Error in getResourcesFallback:', error)
    throw error
  }
}

export async function getResourcesByMilestoneAndLocation({
  milestone,
  latitude = undefined,
  longitude = undefined,
  radiusMiles = 50,
  tags = [],
  verifiedOnly = false,
  limit = 50,
  offset = 0
}) {
  if (!milestone) {
    throw new Error('Milestone is required')
  }

  // Use fallback for now - RPC has type matching issues
  return await getResourcesFallback({
    milestone,
    latitude,
    longitude,
    radiusMiles,
    tags,
    verifiedOnly,
    limit,
    offset
  })
}

export async function updateResourceAddress(resourceId, addressFields) {
  if (!resourceId) {
    throw new Error('Resource ID is required')
  }
  if (!addressFields.address) {
    throw new Error('Address is required')
  }
  if (!addressFields.country) {
    throw new Error('Country code is required')
  }

  // Geocode the new address
  const coordinates = await geocodeAddress({
    address: addressFields.address,
    city: addressFields.city || '',
    state: addressFields.state || '',
    zipCode: addressFields.zip_code || '',
    country: addressFields.country
  })

  if (!coordinates) {
    throw new Error('Failed to geocode the new address. Please verify the address is correct.')
  }

  // Update the resource in the database
  const updateData = {
    address: addressFields.address.trim(),
    city: addressFields.city?.trim() || null,
    state: addressFields.state?.trim() || null,
    zip_code: addressFields.zip_code?.trim() || null,
    country: addressFields.country.toUpperCase().trim(),
    coordinates: `POINT(${coordinates.lng} ${coordinates.lat})`,
    lat: coordinates.lat,
    lng: coordinates.lng
  }

  const { data, error } = await supabase
    .from('care_resources')
    .update(updateData)
    .eq('id', resourceId)
    .select()
    .single()

  if (error) {
    throw handleSupabaseError(error, {
      operation: 'updateResourceAddress',
      table: 'care_resources',
    })
  }

  return {
    ...data,
    coordinates: { lat: data.lat, lng: data.lng }
  }
}
