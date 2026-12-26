import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getEventStatus } from '@haude/client/event-status'
import { formatTourDate } from './farm-tour-status'

describe('formatTourDate', () => {
  it('API 的 UTC 午夜時間顯示成同一天的中文日期', () => {
    expect(formatTourDate('2026-07-26T00:00:00.000Z')).toBe('2026年7月26日（日）')
  })
})

describe('getEventStatus', () => {
  // 2026-03-10 00:30 in Taiwan, still 2026-03-09 in UTC
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-03-09T16:30:00Z') })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('日期已過就算已結束，不管後台狀態還停在 upcoming', () => {
    expect(getEventStatus({ date: '2026-03-09T00:00:00.000Z', status: 'upcoming' })).toBe('completed')
  })

  it('當天仍照後台狀態', () => {
    expect(getEventStatus({ date: '2026-03-10T00:00:00.000Z', status: 'upcoming' })).toBe('upcoming')
  })

  it('已取消的行程過期後仍顯示已取消', () => {
    expect(getEventStatus({ date: '2026-03-09', status: 'cancelled' })).toBe('cancelled')
  })
})
