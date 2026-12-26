import { useState } from 'react'
import { ordersApi } from '../services/api'
import type { OrderStatus } from '@haude/types'
import { useApiMutation, useApiQuery } from '../lib/use-api'

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'expired'

export interface Order {
  id: string
  orderNumber: string
  userId: string
  userName?: string
  userEmail?: string
  items: {
    productId: string
    productName: string
    quantity: number
    unitPrice: number
    subtotal: number
  }[]
  totalAmount: number
  status: OrderStatus
  paymentStatus?: PaymentStatus
  paymentMethod?: string
  shippingAddress?: string
  shippingPhone?: string
  note?: string
  createdAt: string
  updatedAt: string
}

const DEFAULT_PAGE_SIZE = 20

interface OrderStatusChange {
  status?: OrderStatus
  paymentStatus?: PaymentStatus
}

export function useOrders() {
  const [{ limit, offset }, setWindow] = useState({ limit: DEFAULT_PAGE_SIZE, offset: 0 })

  const { data, isLoading, isPlaceholderData, error, refetch } = useApiQuery({
    queryKey: ['orders', 'list', limit, offset],
    load: () => ordersApi.getAll(limit, offset),
    errorText: '載入訂單失敗',
    keepPrevious: true,
  })
  const update = useApiMutation({
    send: ({ id, change }: { id: string; change: OrderStatusChange }) => ordersApi.updateStatus(id, change),
    refresh: [['orders']],
    errorText: '更新狀態失敗，請稍後再試',
  })

  const total = data?.total ?? 0
  const currentPage = Math.floor(offset / limit) + 1
  // While the next page loads, `data` is still the previous page
  const hasMore = !isPlaceholderData && (data?.hasMore ?? false)
  const goToPage = (page: number) => setWindow({ limit, offset: (page - 1) * limit })

  return {
    orders: data?.orders ?? [],
    isLoading,
    error,
    refetch,
    /** true on success; otherwise the API's reason (e.g. "refund first") for the UI to show */
    updateOrderStatus: async (id: string, change: OrderStatusChange): Promise<true | string> => {
      const result = await update.submit({ id, change })
      return result.ok ? true : result.error
    },
    isUpdating: update.isPending,
    pagination: { total, limit, offset, hasMore, currentPage, totalPages: Math.ceil(total / limit) || 1 },
    goToPage,
    nextPage: () => {
      if (hasMore) goToPage(currentPage + 1)
    },
    prevPage: () => {
      if (currentPage > 1) goToPage(currentPage - 1)
    },
    /** Back to the first page */
    setPageSize: (size: number) => setWindow({ limit: size, offset: 0 }),
  }
}
