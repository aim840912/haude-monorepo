'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { AxiosInstance } from 'axios'
import { create } from 'zustand'
import type { MaintenanceStatus, SystemBanner, SystemStatusResponse } from '@haude/types'

interface SystemState {
  // 狀態
  status: 'ok' | 'degraded' | 'maintenance' | 'loading' | 'error'
  maintenance: MaintenanceStatus
  banners: SystemBanner[]
  lastUpdated: string | null
  error: string | null

  // 本地狀態（已關閉的公告 ID）
  dismissedBannerIds: Set<string>

  // Actions
  setStatus: (response: SystemStatusResponse) => void
  setError: (error: string) => void
  setLoading: () => void
  dismissBanner: (id: string) => void
  clearDismissed: () => void
}

export const useSystemStore = create<SystemState>((set) => ({
  status: 'loading',
  maintenance: {
    isMaintenanceMode: false,
    allowedRoles: ['ADMIN'],
  },
  banners: [],
  lastUpdated: null,
  error: null,
  dismissedBannerIds: new Set(),

  setStatus: (response) =>
    set({
      status: response.status,
      maintenance: response.maintenance,
      banners: response.banners,
      lastUpdated: response.timestamp,
      error: null,
    }),

  setError: (error) =>
    set({
      status: 'error',
      error,
    }),

  setLoading: () =>
    set({
      status: 'loading',
      error: null,
    }),

  dismissBanner: (id) =>
    set((state) => ({
      dismissedBannerIds: new Set([...state.dismissedBannerIds, id]),
    })),

  clearDismissed: () =>
    set({
      dismissedBannerIds: new Set(),
    }),
}))

/** 使用者還沒關閉的公告 */
export function getVisibleBanners(state: SystemState): SystemBanner[] {
  return state.banners.filter((banner) => !state.dismissedBannerIds.has(banner.id))
}

const POLL_INTERVAL = 60000 // 60 秒

interface UseSystemStatusOptions {
  api: AxiosInstance
  /** Must be a stable function: it is an effect dependency */
  onError: (error: unknown) => void
}

/**
 * 系統狀態輪詢 Hook
 *
 * 定期從 API 獲取系統狀態（維護模式、公告等）
 * 適用於根 layout，確保全站都能感知系統狀態變化
 */
export function useSystemStatus({ api, onError }: UseSystemStatusOptions) {
  const { setStatus, setError, setLoading } = useSystemStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchStatus = useCallback(async () => {
    try {
      const response = await api.get<SystemStatusResponse>('/system/status')
      setStatus(response.data)
    } catch (error) {
      // 網路錯誤時不更新狀態，保留上次成功的狀態
      // 只有第一次載入失敗才設定錯誤
      const currentStatus = useSystemStore.getState().status
      if (currentStatus === 'loading') {
        setError(error instanceof Error ? error.message : 'Failed to fetch system status')
      }
      // 靜默失敗，不影響使用者體驗
      onError(error)
    }
  }, [api, onError, setStatus, setError])

  useEffect(() => {
    // 初始載入
    setLoading()
    fetchStatus()

    const start = () => {
      intervalRef.current = setInterval(fetchStatus, POLL_INTERVAL)
    }
    const stop = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stop()
      } else {
        fetchStatus()
        start()
      }
    }

    start()
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [fetchStatus, setLoading])

  // 提供手動刷新功能
  const refresh = useCallback(() => {
    fetchStatus()
  }, [fetchStatus])

  return { refresh }
}
