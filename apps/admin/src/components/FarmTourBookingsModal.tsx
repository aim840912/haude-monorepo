import { X } from 'lucide-react'
import type { FarmTourBooking, FarmTourWithBookings } from '@haude/types'

interface FarmTourBookingsModalProps {
  farmTour: FarmTourWithBookings
  onClose: () => void
}

const statusLabels: Record<FarmTourBooking['status'], string> = {
  pending: '已預約',
  confirmed: '已確認',
  cancelled: '已取消',
}

/** 單一活動的預約名單：店家靠這裡的姓名與電話聯絡客人 */
export function FarmTourBookingsModal({ farmTour, onClose }: FarmTourBookingsModalProps) {
  const bookings = [...farmTour.bookings].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  )
  const active = bookings.filter((b) => b.status !== 'cancelled')
  const people = active.reduce((sum, b) => sum + b.participants, 0)

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookings-title"
        className="bg-white rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <div>
            <h2 id="bookings-title" className="text-lg font-semibold text-gray-900">
              {farmTour.name}的預約
            </h2>
            <p className="text-sm text-gray-500">
              {farmTour.date.slice(0, 10)} {farmTour.startTime} · 有效預約 {active.length} 筆，共 {people} 人
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="關閉"
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {bookings.length === 0 ? (
          <p className="text-center py-12 text-gray-500">還沒有人預約</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-left text-gray-500">
                <tr>
                  <th className="px-6 py-3 font-medium">聯絡人</th>
                  <th className="px-6 py-3 font-medium">電話</th>
                  <th className="px-6 py-3 font-medium">人數</th>
                  <th className="px-6 py-3 font-medium">備註</th>
                  <th className="px-6 py-3 font-medium">預約時間</th>
                  <th className="px-6 py-3 font-medium">狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {bookings.map((booking) => (
                  <tr
                    key={booking.id}
                    className={booking.status === 'cancelled' ? 'text-gray-400' : 'text-gray-900'}
                  >
                    <td className="px-6 py-3 font-medium">{booking.contactName}</td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      <a href={`tel:${booking.contactPhone}`} className="hover:underline">
                        {booking.contactPhone}
                      </a>
                    </td>
                    <td className="px-6 py-3">{booking.participants}</td>
                    <td className="px-6 py-3 whitespace-pre-line">{booking.notes || '—'}</td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      {new Date(booking.createdAt).toLocaleString('zh-TW', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">{statusLabels[booking.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
