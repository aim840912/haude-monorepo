import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { discountsApi } from '../services/api'
import { createQueryWrapper } from '../test/query-wrapper'
import { DiscountsPage } from './DiscountsPage'

vi.mock('../services/api', () => ({ discountsApi: { getAll: vi.fn(), update: vi.fn() } }))

it('清空結束日期與使用上限時送出 null，不是略過', async () => {
  const discount = {
    id: 'd-1',
    code: 'SPRING',
    description: null,
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: null,
    maxDiscount: null,
    usageLimit: 77,
    usageCount: 0,
    perUserLimit: 1,
    startDate: null,
    endDate: '2026-12-31T00:00:00.000Z',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  vi.mocked(discountsApi.getAll).mockResolvedValue({ data: [discount] } as never)
  vi.mocked(discountsApi.update).mockResolvedValue({ data: discount } as never)
  render(<DiscountsPage />, { wrapper: createQueryWrapper() })

  fireEvent.click(await screen.findByTitle(/編輯/))
  fireEvent.change(screen.getByDisplayValue('2026-12-31'), { target: { value: '' } })
  fireEvent.change(screen.getByDisplayValue('77'), { target: { value: '' } })
  fireEvent.click(screen.getByRole('button', { name: /更新|儲存/ }))

  await waitFor(() =>
    expect(discountsApi.update).toHaveBeenCalledWith(
      'd-1',
      expect.objectContaining({ endDate: null, usageLimit: null })
    )
  )
})
