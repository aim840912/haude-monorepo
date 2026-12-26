import { useEffect, useState } from 'react'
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

/**
 * What the signed-in member gets on an order, read from the API because that is
 * what the order will be priced with. The user in authStore does not carry a
 * level, and a level saved at login would go stale after an upgrade.
 *
 * Guests, and members whose level cannot be loaded, get no benefits: the total
 * shown may then be too high, never too low.
 */
export function useMemberBenefits() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [loaded, setLoaded] = useState<Benefits | null>(null)

  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false
    api
      .get<MemberLevelInfo>('/members/me/level')
      .then(({ data }) => data, () => NO_BENEFITS)
      .then((benefits) => {
        if (!cancelled) setLoaded(benefits)
      })
    return () => {
      cancelled = true
      setLoaded(null)
    }
  }, [isAuthenticated])

  const benefits = loaded ?? NO_BENEFITS
  return { ...benefits, ...LEVEL_STYLE[benefits.level], isLoading: isAuthenticated && !loaded }
}
