import { usersApi } from '../services/api'
import { useApiQuery } from '../lib/use-api'

export type UserRole = 'USER' | 'VIP' | 'STAFF' | 'ADMIN'

export interface User {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
  isActive: boolean
  createdAt: string
  updatedAt: string
  orderCount?: number
}

export interface UpdateUserData {
  name?: string
  role?: UserRole
  isActive?: boolean
}

export function useUser(userId: string | undefined) {
  const { data, ...query } = useApiQuery({
    queryKey: ['users', userId],
    load: () => usersApi.getById(userId!),
    enabled: !!userId,
    errorText: '載入會員失敗',
  })
  return { ...query, user: data ?? null }
}
