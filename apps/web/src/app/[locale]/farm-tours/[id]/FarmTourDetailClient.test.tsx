import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { render, screen } from '@testing-library/react'
import type { FarmTour } from '@haude/types'
import { FarmTourDetailClient } from './FarmTourDetailClient'
import { farmToursApi } from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/services/api', () => ({ farmToursApi: { getById: vi.fn() } }))

const cachedFullTour: FarmTour = {
  id: 'tour-1',
  name: '採茶體驗',
  description: '測試',
  date: '2099-01-01T00:00:00.000Z',
  startTime: '09:00',
  endTime: '12:00',
  price: 500,
  maxParticipants: 20,
  currentParticipants: 20,
  location: '梅山茶園',
  status: 'upcoming',
  type: 'harvest',
  imageUrl: null,
  tags: [],
  isActive: true,
  isDraft: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('FarmTourDetailClient', () => {
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: { id: '1', email: 'a@example.com', name: '王小明', createdAt: '2026-01-01' },
    })
  })

  it('快取頁面說已額滿、但有人取消後，仍可預約', async () => {
    vi.mocked(farmToursApi.getById).mockResolvedValue({
      data: { ...cachedFullTour, currentParticipants: 16 },
    } as never)

    render(<FarmTourDetailClient tour={cachedFullTour} initialStatus="upcoming" />)

    expect(await screen.findByLabelText('人數')).toHaveAttribute('max', '4')
  })

  it('行程已下架（404）時不可預約，即使快取頁面還有名額', async () => {
    const response = { status: 404, data: {}, statusText: '', headers: {}, config: { headers: new AxiosHeaders() } }
    vi.mocked(farmToursApi.getById).mockRejectedValue(
      new AxiosError('Not Found', undefined, undefined, undefined, response as AxiosResponse)
    )

    render(
      <FarmTourDetailClient tour={{ ...cachedFullTour, currentParticipants: 5 }} initialStatus="upcoming" />
    )

    expect(await screen.findByRole('button', { name: '無法預約' })).toBeDisabled()
  })

  it('拿不到最新資料時沿用快取內容', async () => {
    vi.mocked(farmToursApi.getById).mockRejectedValue(new Error('offline'))

    render(<FarmTourDetailClient tour={cachedFullTour} initialStatus="upcoming" />)

    expect(await screen.findByRole('button', { name: '已額滿' })).toBeDisabled()
  })
})
