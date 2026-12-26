import { useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { Award, Crown, Star } from 'lucide-react'
import type { MemberLevel, MemberLevelInfo } from '@haude/types'
import { api } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

type Benefits = Pick<
  MemberLevelInfo,
  'level' | 'displayName' | 'discountPercent' | 'freeShipping' | 'pointMultiplier'
>

const NO_BENEFITS: Benefits = {
  level: 'NORMAL',
  displayName: '普通會員',
  discountPercent: 0,
  freeShipping: false,
  pointMultiplier: 1,
}

const LEVEL_STYLE: Record<MemberLevel, { icon: typeof Crown; color: string }> = {
  NORMAL: { icon: Star, color: 'text-gray-500' },
  BRONZE: { icon: Award, color: 'text-amber-600' },
  SILVER: { icon: Award, color: 'text-slate-500' },
  GOLD: { icon: Crown, color: 'text-yellow-600' },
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
  return {
    ...benefits,
    ...LEVEL_STYLE[benefits.level],
    isLoading: isAuthenticated && !loaded,
    failed,
  }
}
