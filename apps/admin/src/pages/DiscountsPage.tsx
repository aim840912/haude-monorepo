import { useState } from 'react'
import { Edit, Trash2, Tag, Calendar, Percent, DollarSign } from 'lucide-react'
import { discountsApi, type DiscountCode } from '../services/api'
import { DiscountEditModal } from '../components/DiscountEditModal'
import { ListPage } from '../components/ListPage'
import { ConfirmDialog } from '../components/ConfirmDialog'
import logger from '../lib/logger'
import { useApiQuery } from '../lib/use-api'

export function DiscountsPage() {
  const { data: discounts = [], isLoading, error, refetch } = useApiQuery({
    queryKey: ['discounts'],
    load: discountsApi.getAll,
    errorText: '無法載入折扣碼資料',
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<DiscountCode | null>(null)
  const [deletingDiscount, setDeletingDiscount] = useState<DiscountCode | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // 過濾折扣碼
  const filteredDiscounts = discounts.filter((d) =>
    d.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
  )

  // 開啟新增 Modal
  const handleOpenCreate = () => {
    setEditingDiscount(null)
    setIsModalOpen(true)
  }

  // 開啟編輯 Modal
  const handleOpenEdit = (discount: DiscountCode) => {
    setEditingDiscount(discount)
    setIsModalOpen(true)
  }

  // 刪除折扣碼
  const handleDelete = async () => {
    if (!deletingDiscount) return

    setIsDeleting(true)
    try {
      await discountsApi.delete(deletingDiscount.id)
      setDeletingDiscount(null)
      void refetch()
    } catch (err) {
      logger.error('刪除折扣碼失敗', { error: err })
      alert('刪除失敗，請稍後再試')
    } finally {
      setIsDeleting(false)
    }
  }

  // 格式化日期顯示
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('zh-TW')
  }

  // 格式化折扣顯示
  const formatDiscount = (discount: DiscountCode) => {
    if (discount.discountType === 'PERCENTAGE') {
      return `${discount.discountValue}% 折扣`
    }
    return `NT$ ${discount.discountValue} 折抵`
  }

  return (
    <ListPage
      title="折扣碼管理"
      isLoading={isLoading}
      error={error}
      onRefresh={refetch}
      create={{ label: '新增折扣碼', onClick: handleOpenCreate }}
      search={{ value: searchQuery, onChange: setSearchQuery, placeholder: '搜尋折扣碼或描述...' }}
      columns={['折扣碼', '類型 / 折扣', '使用次數', '有效期間', '狀態', '操作']}
      isEmpty={filteredDiscounts.length === 0}
      emptyText={searchQuery ? '找不到符合的折扣碼' : '尚無折扣碼資料'}
      footer={
        <>
          {/* Create/Edit Modal */}
          {isModalOpen && (
            <DiscountEditModal
              discount={editingDiscount}
              onClose={() => setIsModalOpen(false)}
              onSaved={() => {
                setIsModalOpen(false)
                void refetch()
              }}
            />
          )}

          {/* Delete Confirm Dialog */}
          <ConfirmDialog
            isOpen={!!deletingDiscount}
            title="刪除折扣碼"
            message={`確定要刪除折扣碼「${deletingDiscount?.code}」嗎？此操作無法復原。`}
            confirmText="刪除"
            cancelText="取消"
            onConfirm={handleDelete}
            onCancel={() => setDeletingDiscount(null)}
            isLoading={isDeleting}
            variant="danger"
          />
        </>
      }
    >
      {filteredDiscounts.map((discount) => (
        <tr key={discount.id} className="hover:bg-gray-50">
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-green-600" />
              <span className="font-mono font-medium text-gray-900">{discount.code}</span>
            </div>
            {discount.description && (
              <p className="text-sm text-gray-500 mt-1">{discount.description}</p>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-2">
              {discount.discountType === 'PERCENTAGE' ? (
                <Percent className="w-4 h-4 text-blue-500" />
              ) : (
                <DollarSign className="w-4 h-4 text-green-500" />
              )}
              <span className="text-gray-900">{formatDiscount(discount)}</span>
            </div>
            {discount.minOrderAmount && (
              <p className="text-xs text-gray-500 mt-1">
                滿 NT$ {discount.minOrderAmount.toLocaleString()} 可用
              </p>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-gray-900">
            {discount.usageCount} / {discount.usageLimit ?? '無限'}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center gap-1 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(discount.startDate)}</span>
              <span>~</span>
              <span>{formatDate(discount.endDate)}</span>
            </div>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <span
              className={`px-2 py-1 text-xs font-medium rounded-full ${
                discount.isActive
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}
            >
              {discount.isActive ? '啟用中' : '已停用'}
            </span>
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-right">
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => handleOpenEdit(discount)}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                title="編輯"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => setDeletingDiscount(discount)}
                className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg"
                title="刪除"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </td>
        </tr>
      ))}
    </ListPage>
  )
}
