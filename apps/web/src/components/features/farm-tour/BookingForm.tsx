'use client'

import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import type { CreateFarmTourBookingDto } from '@/types/farm-tour'

export type BookingDetails = Omit<CreateFarmTourBookingDto, 'tourId'>

interface BookingFormProps {
  defaultName: string
  price: number
  availableSpots: number
  isSubmitting: boolean
  onSubmit: (details: BookingDetails) => void
}

const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500'
const labelClass = 'block text-sm font-medium text-gray-700 mb-1'

/**
 * 農場體驗預約表單：店家靠這裡的姓名與電話聯絡客人
 */
export function BookingForm({
  defaultName,
  price,
  availableSpots,
  isSubmitting,
  onSubmit,
}: BookingFormProps) {
  const [name, setName] = useState(defaultName)
  const [phone, setPhone] = useState('')
  const [participants, setParticipants] = useState('1')
  const [notes, setNotes] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit({
      contactName: name.trim(),
      contactPhone: phone.replace(/-/g, ''),
      participants: Number(participants),
      notes: notes.trim() || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="booking-name" className={labelClass}>
          聯絡人姓名
        </label>
        <input
          id="booking-name"
          type="text"
          autoComplete="name"
          required
          pattern=".*\S.*"
          title="請輸入姓名"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="booking-phone" className={labelClass}>
          手機號碼
        </label>
        <input
          id="booking-phone"
          type="tel"
          autoComplete="tel-national"
          required
          pattern="09[0-9]{2}-?[0-9]{3}-?[0-9]{3}"
          title="請輸入 09 開頭的 10 位手機號碼"
          placeholder="0912-345-678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="booking-participants" className={labelClass}>
          人數
        </label>
        <input
          id="booking-participants"
          type="number"
          required
          min={1}
          max={availableSpots}
          step={1}
          value={participants}
          onChange={(e) => setParticipants(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="booking-notes" className={labelClass}>
          備註（選填）
        </label>
        <textarea
          id="booking-notes"
          rows={2}
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={inputClass}
        />
      </div>
      <p className="text-sm text-gray-600">
        合計 NT$ {(price * (Number(participants) || 0)).toLocaleString()}
      </p>
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 rounded-lg font-medium transition-colors bg-green-700 text-white hover:bg-green-800 disabled:opacity-60"
      >
        {isSubmitting ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            預約中...
          </span>
        ) : (
          '立即預約'
        )}
      </button>
    </form>
  )
}
