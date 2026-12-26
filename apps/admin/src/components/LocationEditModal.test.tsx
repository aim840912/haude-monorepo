import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Location } from '@haude/types'
import { createQueryWrapper } from '../test/query-wrapper'
import { LocationEditModal } from './LocationEditModal'

vi.mock('../services/api', () => ({
  locationImagesApi: { getImages: vi.fn().mockResolvedValue({ data: [] }), deleteImage: vi.fn() },
}))

const shop: Location = {
  id: 'loc-1',
  name: '嘉義店',
  title: null,
  address: '舊地址',
  landmark: '火車站旁',
  phone: '05-1234567',
  lineId: null,
  hours: null,
  closedDays: null,
  parking: null,
  publicTransport: null,
  features: [],
  specialties: [],
  lat: '23.4791',
  lng: '120.4408',
  image: null,
  isMain: false,
  isActive: true,
  isDraft: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('LocationEditModal', () => {
  const onUpdate = vi.fn().mockResolvedValue(true)

  beforeEach(() => {
    onUpdate.mockClear()
    render(<LocationEditModal location={shop} isLoading={false} onClose={vi.fn()} onUpdate={onUpdate} onDelete={vi.fn()} />, {
      wrapper: createQueryWrapper(),
    })
  })

  const type = (from: string, to: string) =>
    fireEvent.change(screen.getByDisplayValue(from), { target: { value: to } })
  const save = () => fireEvent.click(screen.getByRole('button', { name: '儲存變更' }))

  it('改座標、清空地標都會送出', async () => {
    type('23.4791', '23.4561345')
    type('120.4408', '120.4628503')
    type('火車站旁', '')
    save()

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(
        'loc-1',
        expect.objectContaining({ lat: 23.4561345, lng: 120.4628503, landmark: '' })
      )
    )
  })

  it('貼上 Google 地圖複製的「緯度, 經度」時自動拆成兩欄', async () => {
    type('23.4791', '23.4561345, 120.4628503')
    save()

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(
        'loc-1',
        expect.objectContaining({ lat: 23.4561345, lng: 120.4628503 })
      )
    )
  })

  it('清空座標送出 null，讓網站改用地址導航', async () => {
    type('23.4791', '')
    type('120.4408', '')
    save()

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith('loc-1', expect.objectContaining({ lat: null, lng: null }))
    )
  })

  it.each(['', '北緯23', '123'])('緯度填「%s」時擋下，不送出', async (latitude) => {
    type('23.4791', latitude)
    save()

    expect(await screen.findByText(/座標要兩個一起填/)).toBeInTheDocument()
    expect(onUpdate).not.toHaveBeenCalled()
  })
})
