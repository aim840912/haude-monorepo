import type { OrderStatus } from '@haude/types'
import { useMemo, useState } from 'react'
import {
  productsApi,
  ordersApi,
  usersApi,
  dashboardApi,
  type RevenueTrendData,
  type OrderStatusData,
  type TopProductData,
} from '../services/api'
import { useApiQuery } from '../lib/use-api'

export interface DashboardStats {
  totalProducts: number
  totalOrders: number
  totalUsers: number
  totalRevenue: number
}

export interface RecentOrder {
  id: string
  orderNumber: string
  customerName: string
  totalAmount: number
  status: OrderStatus
  createdAt: string
}

export interface RecentUser {
  id: string
  name: string
  email: string
  createdAt: string
}

export type { RevenueTrendData, OrderStatusData, TopProductData }

const RECENT_COUNT = 5

function newestFirst<T extends { createdAt: string }>(rows: T[]): T[] {
  return [...rows]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, RECENT_COUNT)
}

/** A card or chart whose request failed shows zero / empty instead of blocking the page */
export function useDashboard() {
  const [revenuePeriod, setRevenuePeriod] = useState<'day' | 'week' | 'month'>('day')

  const products = useApiQuery({
    queryKey: ['products', 'public'],
    load: productsApi.getAll,
    errorText: '載入產品失敗',
  })
  const orders = useApiQuery({
    queryKey: ['orders', 'dashboard'],
    load: () => ordersApi.getAll(),
    errorText: '載入訂單失敗',
  })
  const orderStats = useApiQuery({
    queryKey: ['orders', 'stats'],
    load: ordersApi.getStats,
    errorText: '載入訂單統計失敗',
  })
  const users = useApiQuery({ queryKey: ['users'], load: usersApi.getAll, errorText: '載入會員失敗' })
  const revenue = useApiQuery({
    queryKey: ['dashboard', 'revenue', revenuePeriod],
    load: () => dashboardApi.getRevenueTrend(revenuePeriod),
    errorText: '載入營收趨勢失敗',
    keepPrevious: true,
  })
  const status = useApiQuery({
    queryKey: ['dashboard', 'order-status'],
    load: dashboardApi.getOrderStatus,
    errorText: '載入訂單狀態失敗',
  })
  const top = useApiQuery({
    queryKey: ['dashboard', 'top-products'],
    load: () => dashboardApi.getTopProducts(10),
    errorText: '載入熱門產品失敗',
  })

  const recentOrders = useMemo<RecentOrder[]>(
    () =>
      newestFirst(orders.data?.orders ?? []).map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: (order.shippingAddress as { name?: string } | undefined)?.name || '未知',
        totalAmount: order.totalAmount,
        status: order.status,
        createdAt: order.createdAt,
      })),
    [orders.data]
  )
  const recentUsers = useMemo<RecentUser[]>(() => newestFirst(users.data ?? []), [users.data])
  const stats: DashboardStats = {
    totalProducts: products.data?.length ?? 0,
    totalOrders: orderStats.data?.totalOrders ?? 0,
    totalUsers: users.data?.length ?? 0,
    totalRevenue: orderStats.data?.totalRevenue ?? 0,
  }

  return {
    stats,
    recentOrders,
    recentUsers,
    revenueTrend: revenue.data ?? [],
    orderStatus: status.data ?? [],
    topProducts: top.data ?? [],
    revenuePeriod,
    setRevenuePeriod,
    isLoading: products.isLoading || orders.isLoading || orderStats.isLoading || users.isLoading,
    isChartLoading: revenue.isLoading || status.isLoading || top.isLoading,
    refetch: async () => {
      await Promise.all([products.refetch(), orders.refetch(), orderStats.refetch(), users.refetch()])
    },
  }
}
