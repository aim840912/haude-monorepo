/**
 * 地點 Hooks
 */

import { useState, useEffect, useCallback } from 'react'
import { locationsApi } from '@/services/api'
import type { Location } from '@haude/types'

interface UseLocationsReturn {
  locations: Location[]
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
}

/**
 * 取得所有地點
 */
export function useLocations(): UseLocationsReturn {
  const [locations, setLocations] = useState<Location[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchLocations = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const { data } = await locationsApi.getAll()
      setLocations(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '載入地點失敗')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLocations()
  }, [fetchLocations])

  return { locations, isLoading, error, refetch: fetchLocations }
}
