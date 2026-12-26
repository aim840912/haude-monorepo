import { useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { MEMBER_LEVEL_DISPLAY } from '@haude/client/status-display'
import { MEMBER_LEVEL_NAMES, type MemberLevelInfo } from '@haude/types'
import { api } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

type Benefits = Pick<
  MemberLevelInfo,
  'level' | 'displayName' | 'discountPercent' | 'freeShipping' | 'pointMultiplier'
>

const NO_BENEFITS: Benefits = {
  level: 'NORMAL',
  displayName: MEMBER_LEVEL_NAMES.NORMAL,
  discountPercent: 0,
  freeShipping: false,
  pointMultiplier: 1,
}

/** Past the API's one-second rate limit window */
const RETRY_DELAY_MS = 1500

async function fetchBenefits(): Promise<Benefits> {
  const request = () => api.get<MemberLevelInfo>('/members/me/level', { timeout: 8000 })
  try {
    return (await request()).data
  } catch (error) {
    // The API client already sends an expired session to the login page
    if (isAxiosError(error) && error.response?.status === 401) throw error
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
    return (await request()).data
  }
}

/**
 * What the signed-in member gets on an order, read from the API because that is
 * what the order will be priced with. The user in authStore does not carry a
 * level, and a level saved at login would go stale after an upgrade.
 *
 * While `isLoading`, no price or level may be shown and no order placed. When
 * `failed`, the page must say so: the total shown lacks the member's benefits,
 * so it may be higher than the order, never lower.
 */
export function useMemberBenefits() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [loaded, setLoaded] = useState<Benefits | 'failed' | null>(null)

  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false
    fetchBenefits()
      .catch(() => 'failed' as const)
      .then((result) => {
        if (!cancelled) setLoaded(result)
      })
    return () => {
      cancelled = true
      setLoaded(null)
    }
  }, [isAuthenticated])

  const failed = loaded === 'failed'
  const benefits = loaded && !failed ? loaded : NO_BENEFITS
  const { icon, textColor } = MEMBER_LEVEL_DISPLAY[benefits.level]
  return {
    ...benefits,
    icon,
    color: textColor,
    isLoading: isAuthenticated && !loaded,
    failed,
  }
}
