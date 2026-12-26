import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { createQueryWrapper } from '../test/query-wrapper'
import { useAuthStore } from '../stores/authStore'
import { queryClient } from './query-client'
import { useApiMutation, useApiQuery } from './use-api'

vi.mock('./logger', () => ({ default: { error: vi.fn() } }))

const httpError = (status: number, message?: string) =>
  new AxiosError(`Request failed with status code ${status}`, undefined, undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { message },
  } as AxiosResponse)

describe('useApiQuery', () => {
  const useList = (load: () => Promise<{ data: string[] }>) =>
    useApiQuery({ queryKey: ['list'], load, errorText: '載入失敗' })

  it('遇到 429 等一秒後重試一次', async () => {
    const load = vi.fn().mockRejectedValueOnce(httpError(429)).mockResolvedValue({ data: ['a'] })
    const { result } = renderHook(() => useList(load), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.data).toEqual(['a']), { timeout: 3000 })
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('其他錯誤不重試，也不把英文狀態碼顯示給使用者', async () => {
    const load = vi.fn().mockRejectedValue(httpError(500))
    const { result } = renderHook(() => useList(load), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.error).toBe('載入失敗'))
    expect(load).toHaveBeenCalledTimes(1)
  })
})

describe('useApiMutation', () => {
  it('寫入成功後，等列表更新完才算完成', async () => {
    const load = vi.fn().mockResolvedValueOnce({ data: 1 }).mockResolvedValue({ data: 2 })
    const send = vi.fn().mockResolvedValue({ data: null })
    const { result } = renderHook(
      () => ({
        list: useApiQuery({ queryKey: ['n'], load, errorText: '' }),
        save: useApiMutation({ send, refresh: [['n']], errorText: '儲存失敗' }),
      }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() => expect(result.current.list.data).toBe(1))

    await act(async () => {
      expect(await result.current.save.submit('x')).toEqual({ ok: true, data: null })
    })

    expect(load).toHaveBeenCalledTimes(2)
  })

  it('失敗時回傳 API 給的原因，不丟例外', async () => {
    const send = vi.fn().mockRejectedValue(httpError(400, '請先退款'))
    const { result } = renderHook(() => useApiMutation({ send, errorText: '儲存失敗' }), {
      wrapper: createQueryWrapper(),
    })

    await act(async () => {
      expect(await result.current.submit('x')).toEqual({ ok: false, error: '請先退款' })
    })
  })
})

it('儲存失敗時不重新讀取列表：避免列表也失敗、編輯視窗連同輸入內容一起消失', async () => {
  const load = vi.fn().mockResolvedValue({ data: 1 })
  const send = vi.fn().mockRejectedValue(httpError(500))
  const { result } = renderHook(
    () => ({
      list: useApiQuery({ queryKey: ['n'], load, errorText: '' }),
      save: useApiMutation({ send, refresh: [['n']], errorText: '儲存失敗' }),
    }),
    { wrapper: createQueryWrapper() }
  )
  await waitFor(() => expect(result.current.list.data).toBe(1))

  await act(async () => void (await result.current.save.submit('x')))

  expect(load).toHaveBeenCalledTimes(1)
})

it('登出時清空快取，下一個帳號看不到前一個人的資料', () => {
  queryClient.setQueryData(['orders'], ['secret'])

  useAuthStore.getState().logout()

  expect(queryClient.getQueryData(['orders'])).toBeUndefined()
})
