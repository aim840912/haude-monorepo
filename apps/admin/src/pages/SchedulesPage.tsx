import { useState } from 'react'
import { Edit, Trash2, Calendar, MapPin, Phone } from 'lucide-react'
import type { Schedule } from '@haude/types'
import { useSchedules } from '../hooks/useSchedules'
import { ScheduleEditModal } from '../components/ScheduleEditModal'
import { ListPage } from '../components/ListPage'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EventStatusBadge } from '../components/EventStatusBadge'

export function SchedulesPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null)
  const [deletingSchedule, setDeletingSchedule] = useState<Schedule | null>(null)
  const { schedules, isLoading, error, refetch, createSchedule, updateSchedule, deleteSchedule, isCreating, isUpdating, isDeleting } = useSchedules()

  // 過濾行程
  const filteredSchedules = schedules.filter(
    (schedule) =>
      schedule.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      schedule.location.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <ListPage
      title="擺攤行程管理"
      isLoading={isLoading}
      error={error}
      onRefresh={refetch}
      create={{ label: '新增行程', onClick: () => setIsCreateModalOpen(true) }}
      search={{ value: searchQuery, onChange: setSearchQuery, placeholder: '搜尋行程名稱或地點...' }}
      columns={['行程名稱', '日期時間', '地點', '聯絡方式', '販售產品', '狀態', '操作']}
      isEmpty={filteredSchedules.length === 0}
      emptyText={searchQuery ? '找不到符合的行程' : '尚無擺攤行程'}
      footer={
        <>
          {/* 行程數量統計 */}
          <div className="mt-4 text-sm text-gray-500">
            共 {filteredSchedules.length} 個行程
            {searchQuery && ` (搜尋結果)`}
          </div>

          {/* 新增行程 Modal */}
          {isCreateModalOpen && (
            <ScheduleEditModal
              schedule={null}
              isLoading={isCreating}
              onClose={() => setIsCreateModalOpen(false)}
              onSave={createSchedule}
            />
          )}

          {/* 編輯行程 Modal */}
          {editingSchedule && (
            <ScheduleEditModal
              schedule={editingSchedule}
              isLoading={isUpdating}
              onClose={() => setEditingSchedule(null)}
              onSave={(data) => updateSchedule(editingSchedule.id, data)}
            />
          )}

          {/* 刪除確認 Dialog */}
          {deletingSchedule && (
            <ConfirmDialog
              isOpen={!!deletingSchedule}
              isLoading={isDeleting}
              title="確認刪除"
              message={`確定要刪除「${deletingSchedule.title}」嗎？此操作無法復原。`}
              confirmText="確認刪除"
              cancelText="取消"
              variant="danger"
              onConfirm={async () => {
                const success = await deleteSchedule(deletingSchedule.id)
                if (success) {
                  setDeletingSchedule(null)
                }
              }}
              onCancel={() => setDeletingSchedule(null)}
            />
          )}
        </>
      }
    >
      {filteredSchedules.map((schedule) => (
        <tr
          key={schedule.id}
          // Not on the site: fade everything except the status and the actions
          className={`hover:bg-gray-50 ${schedule.isActive ? '' : '[&>td:nth-last-child(n+3)]:opacity-50'}`}
        >
          <td className="px-6 py-4">
            <div className="font-medium text-gray-900">{schedule.title}</div>
            {schedule.specialOffer && (
              <div className="text-sm text-orange-600">{schedule.specialOffer}</div>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-1 text-gray-500">
              <Calendar className="w-4 h-4" />
              <span>{schedule.date.slice(0, 10)}</span>
            </div>
            <div className="text-sm text-gray-400">{schedule.time}</div>
          </td>
          <td className="px-6 py-4">
            <div className="flex items-center gap-1 text-gray-500">
              <MapPin className="w-4 h-4 flex-shrink-0" />
              <span className="line-clamp-2">{schedule.location}</span>
            </div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-1 text-gray-500">
              <Phone className="w-4 h-4" />
              <span>{schedule.contact}</span>
            </div>
          </td>
          <td className="px-6 py-4">
            <div className="flex flex-wrap gap-1">
              {schedule.products.slice(0, 3).map((product, index) => (
                <span
                  key={index}
                  className="px-2 py-0.5 text-xs bg-green-50 text-green-700 rounded"
                >
                  {product}
                </span>
              ))}
              {schedule.products.length > 3 && (
                <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded">
                  +{schedule.products.length - 3}
                </span>
              )}
            </div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <EventStatusBadge event={schedule} />
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-right">
            <button
              onClick={() => setEditingSchedule(schedule)}
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="編輯行程"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeletingSchedule(schedule)}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="刪除行程"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        </tr>
      ))}
    </ListPage>
  )
}
