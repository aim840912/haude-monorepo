import { useState, useEffect } from 'react'
import { CircleCheck, X, Loader2 } from 'lucide-react'
import type { Order } from '../hooks/useOrders'
import { ORDER_STATUS_DISPLAY, PAYMENT_STATUS_DISPLAY } from '@haude/client/status-display'
import { ORDER_STATUS_TRANSITIONS, type OrderStatus, type PaymentStatus } from '@haude/types'

interface OrderStatusModalProps {
  order: Order
  isOpen: boolean
  isUpdating: boolean
  onClose: () => void
  /** true on success; otherwise a reason to show (e.g. "refund first") */
  onSave: (id: string, data: { status?: OrderStatus; paymentStatus?: PaymentStatus }) => Promise<true | string>
}

const statusDescriptions: Record<OrderStatus, string> = {
  pending: '訂單已建立，等待確認',
  confirmed: '訂單已確認，準備處理',
  processing: '訂單正在準備中',
  shipped: '訂單已發貨',
  delivered: '訂單已送達客戶',
  cancelled: '訂單已取消',
  refunded: '訂單已退款',
}

const paymentStatusDescriptions: Record<PaymentStatus, string> = {
  pending: '等待客戶付款',
  paid: '已確認收到款項',
  failed: '付款處理失敗',
  refunded: '已退還款項',
  expired: '付款期限已過',
}

interface StatusOptionsProps<T extends string> {
  label: string
  name: string
  options: readonly T[]
  selected: T
  display: Record<T, { label: string; color: string }>
  descriptions: Record<T, string>
  disabled: boolean
  onSelect: (value: T) => void
  hint?: string | false
}

function StatusOptions<T extends string>({
  label,
  name,
  options,
  selected,
  display,
  descriptions,
  disabled,
  onSelect,
  hint,
}: StatusOptionsProps<T>) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-gray-700 mb-3">{label}</legend>
      {hint && <p className="mb-3 text-xs text-gray-500">{hint}</p>}
      <div className="space-y-2">
        {options.map((value) => (
          <label
            key={value}
            className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
              selected === value ? `${display[value].color} border-2 border-current` : 'border-gray-200 hover:bg-gray-50'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input
              type="radio"
              name={name}
              value={value}
              checked={selected === value}
              onChange={() => onSelect(value)}
              disabled={disabled}
              className="sr-only"
            />
            <div className="flex-1">
              <div className="font-medium">{display[value].label}</div>
              <div className="text-xs text-gray-500">{descriptions[value]}</div>
            </div>
            {selected === value && <CircleCheck className="w-5 h-5 text-green-600" />}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function OrderStatusModal({
  order,
  isOpen,
  isUpdating,
  onClose,
  onSave,
}: OrderStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(order.status)
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<PaymentStatus>(order.paymentStatus ?? 'pending')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (order) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedStatus(order.status)
      setSelectedPaymentStatus(order.paymentStatus ?? 'pending')
      setError(null)
    }
  }, [order])

  if (!isOpen) return null

  // Only offer the current status plus the moves the API accepts
  const allowedStatuses = ORDER_STATUS_TRANSITIONS[order.status] ?? []
  const visibleStatuses = [order.status, ...allowedStatuses]

  const hasChanges =
    selectedStatus !== order.status ||
    selectedPaymentStatus !== (order.paymentStatus ?? 'pending')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!hasChanges) {
      onClose()
      return
    }

    const data: { status?: OrderStatus; paymentStatus?: PaymentStatus } = {}
    if (selectedStatus !== order.status) data.status = selectedStatus
    if (selectedPaymentStatus !== (order.paymentStatus ?? 'pending')) data.paymentStatus = selectedPaymentStatus

    const result = await onSave(order.id, data)

    if (result === true) {
      onClose()
    } else {
      // useOrders always returns a reason (the API's, or its own fallback)
      setError(result)
    }
  }

  const handleBackdropMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isUpdating) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="text-lg font-semibold text-gray-900">更新訂單狀態</h2>
          <button
            onClick={onClose}
            disabled={isUpdating}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* 訂單資訊 */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="text-sm text-gray-500">訂單編號</div>
            <div className="font-medium text-gray-900">{order.orderNumber}</div>
            <div className="mt-2 text-sm text-gray-500">訂單金額</div>
            <div className="font-medium text-gray-900">NT$ {order.totalAmount?.toLocaleString()}</div>
          </div>

          <StatusOptions
            label="訂單狀態"
            name="status"
            options={visibleStatuses}
            selected={selectedStatus}
            display={ORDER_STATUS_DISPLAY}
            descriptions={statusDescriptions}
            disabled={isUpdating}
            onSelect={setSelectedStatus}
            hint={allowedStatuses.length === 0 && '此訂單已是最終狀態，無法再變更。'}
          />

          <StatusOptions
            label="付款狀態"
            name="paymentStatus"
            options={Object.keys(PAYMENT_STATUS_DISPLAY) as PaymentStatus[]}
            selected={selectedPaymentStatus}
            display={PAYMENT_STATUS_DISPLAY}
            descriptions={paymentStatusDescriptions}
            disabled={isUpdating}
            onSelect={setSelectedPaymentStatus}
          />

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isUpdating}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isUpdating || !hasChanges}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
              {isUpdating ? '更新中...' : '更新狀態'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
