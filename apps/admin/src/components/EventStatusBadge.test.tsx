import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { EventStatusBadge } from './EventStatusBadge'

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-03-10T12:00:00+08:00') })
})
afterEach(() => {
  vi.useRealTimers()
})

const future = '2026-03-20T00:00:00.000Z'
const past = '2026-03-01T00:00:00.000Z'

it.each([
  ['已下架', { date: future, status: 'upcoming', isActive: false }],
  ['草稿', { date: future, status: 'upcoming', isActive: true, isDraft: true }],
  ['已結束', { date: past, status: 'upcoming', isActive: true }],
  ['已取消', { date: past, status: 'cancelled', isActive: true }],
  ['即將開始', { date: future, status: 'upcoming', isActive: true }],
] as const)('只顯示一個標籤：%s', (label, event) => {
  const { container } = render(<EventStatusBadge event={event} />)

  expect(container.textContent).toBe(label)
})
