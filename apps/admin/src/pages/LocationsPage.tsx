import { useState } from 'react'
import { Edit, Trash2, MapPin, Phone, Clock, Star } from 'lucide-react'
import type { Location } from '@haude/types'
import { useLocations } from '../hooks/useLocations'
import { LocationEditModal } from '../components/LocationEditModal'
import { ListPage } from '../components/ListPage'
import { useDraftEditor } from '../hooks/useDraftEditor'
import { ConfirmDialog } from '../components/ConfirmDialog'

export function LocationsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [deletingLocation, setDeletingLocation] = useState<Location | null>(null)
  const { locations, isLoading, error, refetch, createDraft, updateLocation, deleteLocation, isUpdating, isDeleting } = useLocations()
  const editor = useDraftEditor(createDraft)


  // 過濾門市
  const filteredLocations = locations.filter((location) =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    location.address.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <ListPage
      title="門市管理"
      isLoading={isLoading}
      error={error}
      onRefresh={refetch}
      create={{ label: '新增門市', ...editor.create }}
      search={{ value: searchQuery, onChange: setSearchQuery, placeholder: '搜尋門市名稱或地址...' }}
      columns={['門市名稱', '地址', '電話', '營業時間', '狀態', '操作']}
      isEmpty={filteredLocations.length === 0}
      emptyText={searchQuery ? '找不到符合的門市' : '尚無門市資料'}
      footer={
        <>
          {/* 門市數量統計 */}
          <div className="mt-4 text-sm text-gray-500">
            共 {filteredLocations.length} 個門市
            {searchQuery && ` (搜尋結果)`}
          </div>

          {/* 編輯/新增門市 Modal（草稿模式也使用編輯 Modal） */}
          {editor.editing && (
            <LocationEditModal
              location={editor.editing}
              isLoading={isUpdating}
              onClose={() => editor.close()}
              onUpdate={updateLocation}
              onDelete={deleteLocation}
            />
          )}

          {/* 刪除確認 Dialog */}
          {deletingLocation && (
            <ConfirmDialog
              isOpen={!!deletingLocation}
              isLoading={isDeleting}
              title="確認刪除"
              message={`確定要刪除「${deletingLocation.name}」嗎？此操作無法復原。`}
              confirmText="確認刪除"
              cancelText="取消"
              variant="danger"
              onConfirm={async () => {
                const success = await deleteLocation(deletingLocation.id)
                if (success) {
                  setDeletingLocation(null)
                }
              }}
              onCancel={() => setDeletingLocation(null)}
            />
          )}
        </>
      }
    >
      {filteredLocations.map((location) => (
        <tr key={location.id} className="hover:bg-gray-50">
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900">{location.name}</span>
              {location.isMain && (
                <span title="主要門市">
                  <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                </span>
              )}
            </div>
            {location.title && (
              <span className="text-sm text-gray-500">{location.title}</span>
            )}
          </td>
          <td className="px-6 py-4">
            <div className="flex items-start gap-1 text-gray-600 max-w-xs">
              <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span className="text-sm truncate" title={location.address}>
                {location.address}
              </span>
            </div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            {location.phone ? (
              <div className="flex items-center gap-1 text-gray-600">
                <Phone className="w-4 h-4" />
                <span className="text-sm">{location.phone}</span>
              </div>
            ) : (
              <span className="text-gray-400">-</span>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            {location.hours ? (
              <div className="flex items-center gap-1 text-gray-600">
                <Clock className="w-4 h-4" />
                <span className="text-sm">{location.hours}</span>
              </div>
            ) : (
              <span className="text-gray-400">-</span>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <span
              className={`px-2 py-1 text-xs font-medium rounded-full ${
                location.isActive
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}
            >
              {location.isActive ? '營業中' : '已關閉'}
            </span>
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-right">
            <button
              onClick={() => editor.edit(location)}
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="編輯門市"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeletingLocation(location)}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="刪除門市"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        </tr>
      ))}
    </ListPage>
  )
}
