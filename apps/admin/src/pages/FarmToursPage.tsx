import { useState } from 'react'
import { Edit, Trash2, Calendar, MapPin, Users, ClipboardList } from 'lucide-react'
import { FARM_TOUR_TYPE_LABELS, type FarmTour, type FarmTourWithBookings } from '@haude/types'
import { useFarmTours } from '../hooks/useFarmTours'
import { FarmTourEditModal } from '../components/FarmTourEditModal'
import { FarmTourBookingsModal } from '../components/FarmTourBookingsModal'
import { ListPage } from '../components/ListPage'
import { useDraftEditor } from '../hooks/useDraftEditor'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EventStatusBadge } from '../components/EventStatusBadge'

export function FarmToursPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [deletingTour, setDeletingTour] = useState<FarmTour | null>(null)
  const [viewingTour, setViewingTour] = useState<FarmTourWithBookings | null>(null)
  const { farmTours, isLoading, error, refetch, createDraft, updateFarmTour, deleteFarmTour, isUpdating, isDeleting } = useFarmTours()
  const editor = useDraftEditor(createDraft)


  // 過濾活動
  const filteredTours = farmTours.filter((tour) =>
    tour.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tour.location.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <ListPage
      title="觀光果園管理"
      isLoading={isLoading}
      error={error}
      onRefresh={refetch}
      create={{ label: '新增活動', ...editor.create }}
      search={{ value: searchQuery, onChange: setSearchQuery, placeholder: '搜尋活動名稱或地點...' }}
      columns={['活動名稱', '類型', '日期時間', '地點', '報名狀況', '價格', '狀態', '操作']}
      isEmpty={filteredTours.length === 0}
      emptyText={searchQuery ? '找不到符合的活動' : '尚無觀光果園活動'}
      footer={
        <>
          {/* 活動數量統計 */}
          <div className="mt-4 text-sm text-gray-500">
            共 {filteredTours.length} 個活動
            {searchQuery && ` (搜尋結果)`}
          </div>

          {/* 編輯/新增活動 Modal（草稿模式也使用編輯 Modal） */}
          {editor.editing && (
            <FarmTourEditModal
              farmTour={editor.editing}
              isLoading={isUpdating}
              onClose={() => editor.close()}
              onUpdate={updateFarmTour}
              onDelete={deleteFarmTour}
            />
          )}

          {viewingTour && (
            <FarmTourBookingsModal farmTour={viewingTour} onClose={() => setViewingTour(null)} />
          )}

          {/* 刪除確認 Dialog */}
          {deletingTour && (
            <ConfirmDialog
              isOpen={!!deletingTour}
              isLoading={isDeleting}
              title="確認刪除"
              message={`確定要刪除「${deletingTour.name}」嗎？此操作無法復原。`}
              confirmText="確認刪除"
              cancelText="取消"
              variant="danger"
              onConfirm={async () => {
                const success = await deleteFarmTour(deletingTour.id)
                if (success) {
                  setDeletingTour(null)
                }
              }}
              onCancel={() => setDeletingTour(null)}
            />
          )}
        </>
      }
    >
      {filteredTours.map((tour) => (
        <tr
          key={tour.id}
          // Not on the site: fade everything except the status and the actions
          className={`hover:bg-gray-50 ${tour.isActive && !tour.isDraft ? '' : '[&>td:nth-last-child(n+3)]:opacity-50'}`}
        >
          <td className="px-6 py-4 whitespace-nowrap">
            <span className="font-medium text-gray-900">{tour.name}</span>
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-gray-500">
            {FARM_TOUR_TYPE_LABELS[tour.type] || tour.type}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-1 text-gray-500">
              <Calendar className="w-4 h-4" />
              <span>{tour.date.slice(0, 10)}</span>
            </div>
            <div className="text-sm text-gray-400">
              {tour.startTime} - {tour.endTime}
            </div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-1 text-gray-500">
              <MapPin className="w-4 h-4" />
              <span>{tour.location}</span>
            </div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4 text-gray-400" />
              <span
                className={
                  tour.currentParticipants >= tour.maxParticipants
                    ? 'text-red-600 font-medium'
                    : 'text-gray-900'
                }
              >
                {tour.currentParticipants} / {tour.maxParticipants}
              </span>
            </div>
            {tour.currentParticipants >= tour.maxParticipants && (
              <span className="text-xs text-red-500">已額滿</span>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-gray-900">
            NT$ {tour.price?.toLocaleString()}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <EventStatusBadge event={tour} />
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-right">
            <button
              onClick={() => setViewingTour(tour)}
              className="inline-flex items-center gap-1 p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
              title="查看預約"
            >
              <ClipboardList className="w-4 h-4" />
              <span className="text-sm">
                {tour.bookings.filter((b) => b.status !== 'cancelled').length}
              </span>
            </button>
            <button
              onClick={() => editor.edit(tour)}
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="編輯活動"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeletingTour(tour)}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="刪除活動"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        </tr>
      ))}
    </ListPage>
  )
}
