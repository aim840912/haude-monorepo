import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FarmTourBookingsModal } from './FarmTourBookingsModal'
import type { FarmTourBooking, FarmTourWithBookings } from '@haude/types'

const booking = (overrides: Partial<FarmTourBooking>): FarmTourBooking => ({
  id: 'b1',
  participants: 2,
  contactName: '王小明',
  contactPhone: '0987654321',
  notes: '素食',
  status: 'pending',
  createdAt: '2026-12-26T08:00:00.000Z',
  updatedAt: '2026-12-26T08:00:00.000Z',
  tourId: 't1',
  userId: 'u1',
  ...overrides,
})

const tour = (bookings: FarmTourBooking[]) =>
  ({ id: 't1', name: '採茶體驗', date: '2027-03-20T00:00:00.000Z', startTime: '09:00', bookings }) as FarmTourWithBookings

describe('FarmTourBookingsModal', () => {
  it('顯示聯絡人、可撥打的電話與備註', () => {
    render(<FarmTourBookingsModal farmTour={tour([booking({})])} onClose={vi.fn()} />)

    expect(screen.getByText('王小明')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '0987654321' })).toHaveAttribute('href', 'tel:0987654321')
    expect(screen.getByText('素食')).toBeInTheDocument()
  })

  it('總人數不算已取消的預約', () => {
    const bookings = [booking({}), booking({ id: 'b2', participants: 5, status: 'cancelled' })]
    render(<FarmTourBookingsModal farmTour={tour(bookings)} onClose={vi.fn()} />)

    expect(screen.getByText(/有效預約 1 筆，共 2 人/)).toBeInTheDocument()
  })
})
