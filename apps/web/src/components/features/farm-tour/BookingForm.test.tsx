import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BookingForm } from './BookingForm'

function renderForm() {
  const onSubmit = vi.fn()
  render(
    <BookingForm defaultName="王小明" price={500} availableSpots={3} isSubmitting={false} onSubmit={onSubmit} />
  )
  return onSubmit
}

describe('BookingForm', () => {
  it('送出客人填的聯絡資料與人數，不是預設假資料', () => {
    const onSubmit = renderForm()

    fireEvent.change(screen.getByLabelText('手機號碼'), { target: { value: '0987-654-321' } })
    fireEvent.change(screen.getByLabelText('人數'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: '立即預約' }))

    expect(onSubmit).toHaveBeenCalledWith({
      contactName: '王小明',
      contactPhone: '0987654321',
      participants: 2,
      notes: undefined,
    })
  })

  it.each([
    ['沒填電話', '手機號碼', ''],
    ['電話格式不對', '手機號碼', '12345'],
    ['人數超過剩餘名額', '人數', '4'],
  ])('%s時不送出', (_label, field, value) => {
    const onSubmit = renderForm()

    fireEvent.change(screen.getByLabelText('手機號碼'), { target: { value: '0987654321' } })
    fireEvent.change(screen.getByLabelText(field), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: '立即預約' }))

    expect(onSubmit).not.toHaveBeenCalled()
  })
})
