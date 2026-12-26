import { useInfiniteQuery } from '@tanstack/react-query'
import { membersApi, type MemberLevel } from '../services/api'
import { apiErrorMessage, useApiQuery } from '../lib/use-api'

const HISTORY_PAGE_SIZE = 10

interface UseMembersOptions {
  level?: MemberLevel
  search?: string
  limit?: number
  offset?: number
}

export function useMembers(options?: UseMembersOptions) {
  const { data, ...query } = useApiQuery({
    queryKey: ['members', 'list', options],
    load: () => membersApi.getAll(options),
    errorText: '載入會員失敗',
    keepPrevious: true,
  })
  return { ...query, members: data?.items ?? [], total: data?.total ?? 0, hasMore: data?.hasMore ?? false }
}

interface HistoryPage<T> {
  items: T[]
  hasMore: boolean
}

function useHistory<T>(
  name: 'levels' | 'points',
  memberId: string | undefined,
  load: (page: { limit: number; offset: number }) => Promise<{ data: HistoryPage<T> }>
) {
  return useInfiniteQuery({
    queryKey: ['members', 'detail', memberId, name],
    queryFn: async ({ pageParam }) => (await load({ limit: HISTORY_PAGE_SIZE, offset: pageParam })).data,
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.hasMore ? pages.reduce((count, page) => count + page.items.length, 0) : undefined,
    enabled: !!memberId,
  })
}

export function useMemberDetail(memberId: string | undefined) {
  const detail = useApiQuery({
    queryKey: ['members', 'detail', memberId],
    load: () => membersApi.getById(memberId!),
    enabled: !!memberId,
    errorText: '載入會員詳情失敗',
  })
  const levels = useHistory('levels', memberId, (page) => membersApi.getLevelHistory(memberId!, page))
  const points = useHistory('points', memberId, (page) => membersApi.getPointsHistory(memberId!, page))
  // A failed "load more" keeps what is already on screen
  const historyError = (levels.data ? null : levels.error) ?? (points.data ? null : points.error)

  return {
    member: detail.data ?? null,
    levelHistory: levels.data?.pages.flatMap((page) => page.items) ?? [],
    pointsHistory: points.data?.pages.flatMap((page) => page.items) ?? [],
    isLoading: detail.isLoading || levels.isLoading || points.isLoading,
    error: detail.error ?? (historyError ? apiErrorMessage(historyError, '載入會員詳情失敗') : null),
    refetch: async () => {
      await Promise.all([detail.refetch(), levels.refetch(), points.refetch()])
    },
    loadMoreLevelHistory: async () => void (await levels.fetchNextPage()),
    loadMorePointsHistory: async () => void (await points.fetchNextPage()),
    hasMoreLevelHistory: levels.hasNextPage,
    hasMorePointsHistory: points.hasNextPage,
  }
}
