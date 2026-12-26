import { useState, useEffect, useCallback } from 'react'
import { X, Loader2 } from 'lucide-react'
import type { FarmTour, CreateFarmTourData, UpdateFarmTourData } from '../hooks/useFarmTours'
import { ImageManager } from './ImageManager'
import { farmTourImagesApi, type FarmTourImage } from '../services/api'
import logger from '../lib/logger'

interface FarmTourEditModalProps {
  farmTour: FarmTour | null  // null = 新增模式
  isOpen: boolean
  isLoading: boolean
  onClose: () => void
  onCreate?: (data: CreateFarmTourData) => Promise<boolean>
  onUpdate?: (id: string, data: UpdateFarmTourData) => Promise<boolean>
  onDelete?: (id: string) => Promise<boolean>  // 用於草稿取消時刪除
}

const typeOptions = [
  { value: 'harvest', label: '採收體驗' },
  { value: 'workshop', label: '手作工坊' },
  { value: 'tour', label: '農場導覽' },
  { value: 'tasting', label: '品茗體驗' },
] as const

const statusOptions = [
  { value: 'upcoming', label: '即將開始' },
  { value: 'ongoing', label: '進行中' },
  { value: 'completed', label: '已結束' },
  { value: 'cancelled', label: '已取消' },
] as const

export function FarmTourEditModal({
  farmTour,
  isOpen,
  isLoading,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: FarmTourEditModalProps) {
  const isEditMode = farmTour !== null
  const isDraftMode = farmTour?.isDraft === true  // 草稿模式（新增時建立的草稿）

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    date: '',
    startTime: '',
    endTime: '',
    price: 0,
    maxParticipants: 0,
    location: '',
    imageUrl: '',
    type: 'tour' as FarmTour['type'],
    status: 'upcoming' as FarmTour['status'],
    isActive: true,
  })
  const [error, setError] = useState<string | null>(null)
  const [images, setImages] = useState<FarmTourImage[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [newlyUploadedIds, setNewlyUploadedIds] = useState<string[]>([])  // 追蹤新上傳的圖片
  // 追蹤待刪除的圖片 ID（儲存時才真正刪除）
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[]>([])

  // 載入圖片
  const loadImages = useCallback(async (farmTourId: string) => {
    setIsLoadingImages(true)
    try {
      const { data } = await farmTourImagesApi.getImages(farmTourId)
      setImages(data)
    } catch (err) {
      logger.error('載入圖片失敗', { error: err })
    } finally {
      setIsLoadingImages(false)
    }
  }, [])

  // 圖片變更處理（接收新上傳的圖片 ID）
  const handleImagesChange = useCallback((newImageIds?: string[]) => {
    // 追蹤新上傳的圖片 ID（用於取消時清理）
    if (newImageIds && newImageIds.length > 0) {
      setNewlyUploadedIds(prev => [...prev, ...newImageIds])
    }
    if (farmTour?.id) {
      loadImages(farmTour.id)
    }
  }, [farmTour?.id, loadImages])

  // 標記圖片為待刪除
  const handleMarkForDelete = useCallback((imageId: string) => {
    // 如果是新上傳的圖片，從 newlyUploadedIds 移除
    if (newlyUploadedIds.includes(imageId)) {
      setNewlyUploadedIds(prev => prev.filter(id => id !== imageId))
    }
    // 加入待刪除列表
    setPendingDeleteIds(prev => [...prev, imageId])
  }, [newlyUploadedIds])

  // 復原圖片（取消待刪除標記）
  const handleRestoreImage = useCallback((imageId: string) => {
    setPendingDeleteIds(prev => prev.filter(id => id !== imageId))
  }, [])

  // 處理取消（草稿模式刪除整個草稿；非草稿模式刪除新上傳的圖片）
  const handleCancel = useCallback(async () => {
    // 草稿模式：刪除整個活動（包含所有圖片）
    if (isDraftMode && farmTour?.id && onDelete) {
      setIsCancelling(true)
      try {
        await onDelete(farmTour.id)
      } catch (err) {
        logger.error('刪除草稿活動失敗', { error: err })
      } finally {
        setIsCancelling(false)
        setNewlyUploadedIds([])
        setPendingDeleteIds([])
        onClose()
      }
      return
    }

    // 非草稿模式：
    // - pendingDeleteIds → 直接清空（還沒真正刪除）
    // - newlyUploadedIds → 需要調用 API 刪除
    if (newlyUploadedIds.length === 0 || !farmTour?.id) {
      setPendingDeleteIds([])
      onClose()
      return
    }

    // 非草稿模式：刪除本次新上傳的圖片
    setIsCancelling(true)
    try {
      await Promise.all(
        newlyUploadedIds.map(imageId =>
          farmTourImagesApi.deleteImage(farmTour.id, imageId).catch(err => {
            logger.error(`刪除圖片 ${imageId} 失敗`, { error: err })
          })
        )
      )
    } finally {
      setIsCancelling(false)
      setNewlyUploadedIds([])
      setPendingDeleteIds([])
      onClose()
    }
  }, [isDraftMode, newlyUploadedIds, farmTour?.id, onClose, onDelete])

  useEffect(() => {
    if (isEditMode && farmTour) {
      // 編輯模式或草稿模式：載入現有活動資料
      // 草稿模式下，name 可能是「未命名活動」，這裡清空讓用戶填寫
      setFormData({
        name: isDraftMode ? '' : (farmTour.name || ''),
        description: farmTour.description || '',
        date: farmTour.date ? farmTour.date.split('T')[0] : '',  // 處理 ISO 日期
        startTime: farmTour.startTime || '',
        endTime: farmTour.endTime || '',
        price: farmTour.price || 0,
        maxParticipants: farmTour.maxParticipants || 20,
        location: farmTour.location || '',
        imageUrl: farmTour.imageUrl || '',
        type: farmTour.type || 'tour',
        status: farmTour.status || 'upcoming',
        isActive: farmTour.isActive ?? true,
      })
      setError(null)
      setNewlyUploadedIds([])  // 重置新圖片追蹤
      setPendingDeleteIds([])  // 重置待刪除追蹤
      // 載入圖片
      loadImages(farmTour.id)
    } else {
      // 純新增模式（無草稿）：重置為空表單
      setFormData({
        name: '',
        description: '',
        date: '',
        startTime: '',
        endTime: '',
        price: 0,
        maxParticipants: 20,
        location: '',
        imageUrl: '',
        type: 'tour',
        status: 'upcoming',
        isActive: true,
      })
      setError(null)
      setImages([])
      setNewlyUploadedIds([])  // 重置新圖片追蹤
      setPendingDeleteIds([])  // 重置待刪除追蹤
    }
  }, [farmTour, isEditMode, isDraftMode, loadImages])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!formData.name.trim()) {
      setError('活動名稱不能為空')
      return
    }
    if (!formData.date) {
      setError('請選擇日期')
      return
    }
    if (!formData.startTime || !formData.endTime) {
      setError('請填寫開始與結束時間')
      return
    }
    if (!formData.location.trim()) {
      setError('請填寫地點')
      return
    }
    if (formData.price < 0) {
      setError('價格不能為負數')
      return
    }
    if (formData.maxParticipants < 1) {
      setError('人數上限至少為 1')
      return
    }

    // 步驟 1: 先刪除被標記的圖片
    if (pendingDeleteIds.length > 0 && farmTour?.id) {
      try {
        await Promise.all(
          pendingDeleteIds.map(imageId =>
            farmTourImagesApi.deleteImage(farmTour.id, imageId)
          )
        )
      } catch (err) {
        logger.error('刪除圖片失敗', { error: err })
        setError('部分圖片刪除失敗，請稍後再試')
        return
      }
    }

    let success = false

    if (isEditMode && farmTour && onUpdate) {
      // 編輯模式或草稿模式：都使用 update
      success = await onUpdate(farmTour.id, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        price: formData.price,
        maxParticipants: formData.maxParticipants,
        location: formData.location.trim(),
        imageUrl: formData.imageUrl.trim() || undefined,
        type: formData.type,
        status: formData.status,
        isActive: formData.isActive,
        // 草稿模式提交時，設置 isDraft: false 轉為正式資料
        ...(isDraftMode && { isDraft: false }),
      } as UpdateFarmTourData)
    } else if (!isEditMode && onCreate) {
      // 純新增模式（無草稿）
      success = await onCreate({
        name: formData.name.trim(),
        description: formData.description.trim(),
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        price: formData.price,
        maxParticipants: formData.maxParticipants,
        location: formData.location.trim(),
        imageUrl: formData.imageUrl.trim() || undefined,
        type: formData.type,
      })
    }

    if (success) {
      setNewlyUploadedIds([])
      setPendingDeleteIds([])
      onClose()
    } else {
      setError(isEditMode ? '更新失敗，請稍後再試' : '新增失敗，請稍後再試')
    }
  }

  const handleBackdropMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isLoading && !isCancelling) {
      handleCancel()
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="text-lg font-semibold text-gray-900">
            {isDraftMode ? '新增活動' : isEditMode ? '編輯活動' : '新增活動'}
          </h2>
          <button
            onClick={handleCancel}
            disabled={isLoading || isCancelling}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* 活動名稱 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              活動名稱 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>

          {/* 類型與狀態 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                活動類型
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as FarmTour['type'] })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              >
                {typeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                狀態
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as FarmTour['status'] })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 日期與時間 */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                日期 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                開始時間
              </label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                結束時間
              </label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* 地點 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              地點
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>

          {/* 價格與人數 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                價格 (NT$)
              </label>
              <input
                type="number"
                value={formData.price || ''}
                onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                min="0"
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                人數上限
              </label>
              <input
                type="number"
                value={formData.maxParticipants || ''}
                onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                min="1"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* 描述 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              活動描述
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
              disabled={isLoading}
            />
          </div>

          {/* 活動圖片 - 編輯模式和草稿模式都顯示上傳器 */}
          {farmTour ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                活動圖片
              </label>
              {isLoadingImages ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                </div>
              ) : (
                <ImageManager
                  entityId={farmTour.id}
                  images={images}
                  imagesApi={farmTourImagesApi}
                  onImagesChange={handleImagesChange}
                  disabled={isLoading || isCancelling}
                  label="農場體驗圖片"
                  pendingDeleteIds={pendingDeleteIds}
                  onMarkForDelete={handleMarkForDelete}
                  onRestoreImage={handleRestoreImage}
                />
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                活動圖片 URL
              </label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://example.com/image.jpg"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                disabled={isLoading}
              />
              <p className="text-xs text-gray-500 mt-1">
                儲存後可上傳多張圖片
              </p>
              {/* 圖片預覽 */}
              {formData.imageUrl && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">圖片預覽：</p>
                  <div className="relative w-full max-w-xs aspect-video bg-gray-100 rounded-lg overflow-hidden">
                    <img
                      src={formData.imageUrl}
                      alt="活動圖片預覽"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                        e.currentTarget.nextElementSibling?.classList.remove('hidden')
                      }}
                    />
                    <div className="hidden absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
                      圖片載入失敗
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {isEditMode && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                disabled={isLoading}
              />
              <span className="text-sm text-gray-700">上架（取消勾選後，網站上看不到也不能預約）</span>
            </label>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleCancel}
              disabled={isLoading || isCancelling}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              {isCancelling && <Loader2 className="w-4 h-4 animate-spin" />}
              取消
            </button>
            <button
              type="submit"
              disabled={isLoading || isCancelling}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isLoading ? '儲存中...' : isDraftMode ? '新增活動' : isEditMode ? '儲存變更' : '新增活動'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
