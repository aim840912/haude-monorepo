import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { notificationsApi } from '../services/api'
import { useApiMutation, useApiQuery } from '../lib/use-api'

const KEY = ['notifications']
const UNREAD_POLL_MS = 30_000

export function useNotifications() {
  const client = useQueryClient()
  const list = useApiQuery({
    queryKey: [...KEY, 'list'],
    load: () => notificationsApi.getAll({ limit: 50 }),
    errorText: '無法載入通知',
  })
  // Only the count is polled (and only while the tab is visible)
  const unread = useApiQuery({
    queryKey: [...KEY, 'unread'],
    load: notificationsApi.getUnreadCount,
    errorText: '無法載入未讀數量',
    refetchInterval: UNREAD_POLL_MS,
  })
  const read = useApiMutation({
    send: (id: string) => notificationsApi.markAsRead(id),
    refresh: [KEY],
    errorText: '標記已讀失敗',
  })
  const readAll = useApiMutation({
    send: () => notificationsApi.markAllAsRead(),
    refresh: [KEY],
    errorText: '標記已讀失敗',
  })
  const remove = useApiMutation({
    send: (id: string) => notificationsApi.delete(id),
    refresh: [KEY],
    errorText: '刪除通知失敗',
  })

  const refresh = useCallback(() => client.invalidateQueries({ queryKey: KEY }), [client])

  return {
    notifications: list.data?.notifications ?? [],
    unreadCount: unread.data?.count ?? 0,
    isLoading: list.isLoading,
    error: list.error,
    refresh,
    markAsRead: async (id: string) => void (await read.submit(id)),
    markAllAsRead: async () => void (await readAll.submit(undefined)),
    deleteNotification: async (id: string) => void (await remove.submit(id)),
  }
}
