import { useState } from 'react'
import { Search, Eye, RefreshCw, Edit, Loader2, ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useOrders, Order, PaymentStatus } from '../hooks/useOrders'
import { useApiQuery } from '../lib/use-api'
import { OrderStatusModal } from '../components/OrderStatusModal'
import { OrderDetailModal } from '../components/OrderDetailModal'
import { ordersApi } from '../services/api'
import { exportOrdersCsv } from '../utils/exportExcel'
import type { OrderStatus } from '@haude/types'

const statusLabels: Record<OrderStatus, string> = {
  pending: '待處理',
  confirmed: '已確認',
  processing: '處理中',
  shipped: '已出貨',
  delivered: '已送達',
  cancelled: '已取消',
  refunded: '已退款',
}

const statusColors: Record<OrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-800',
  refunded: 'bg-red-100 text-red-800',
}

const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: '待付款',
  paid: '已付款',
  failed: '付款失敗',
  refunded: '已退款',
  expired: '已過期',
}

const paymentStatusColors: Record<PaymentStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  refunded: 'bg-purple-100 text-purple-800',
  expired: 'bg-gray-100 text-gray-800',
}

export function OrdersPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [editingOrder, setEditingOrder] = useState<Order | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const detail = useApiQuery({
    queryKey: ['orders', 'detail', viewingId],
    load: () => ordersApi.getById(viewingId!),
    enabled: !!viewingId,
    errorText: '載入訂單失敗',
  })
  const detailLoading = detail.isLoading
  const [exportStartDate, setExportStartDate] = useState('')
  const [exportEndDate, setExportEndDate] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const {
    orders,
    isLoading,
    error,
    refetch,
    updateOrderStatus,
    isUpdating,
    pagination,
    nextPage,
    prevPage,
    setPageSize,
  } = useOrders()

  // 查看訂單詳情
  // 匯出訂單 CSV
  const handleExport = async () => {
    setIsExporting(true)
    try {
      const filters =
        exportStartDate || exportEndDate
          ? { startDate: exportStartDate || undefined, endDate: exportEndDate || undefined }
          : undefined
      const { data } = await ordersApi.getForExport(filters)
      exportOrdersCsv(
        data.orders || [],
        exportStartDate && exportEndDate
          ? { start: exportStartDate, end: exportEndDate }
          : undefined,
      )
    } catch {
      // Silent fail — CSV download simply won't trigger
    } finally {
      setIsExporting(false)
    }
  }

  // 過濾訂單
  const filteredOrders = orders.filter(
    (order) =>
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.userEmail?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={refetch}
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          <RefreshCw className="w-4 h-4" />
          重試
        </button>
      </div>
    )
  }

  return (
    <div>
      {detail.error && (
        <p role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          無法開啟訂單詳情：{detail.error}
        </p>
      )}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">訂單管理</h1>
        <button
          onClick={refetch}
          className="p-2 text-gray-600 hover:text-green-600 hover:bg-gray-100 rounded-lg"
          title="重新整理"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Search & Export */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋訂單編號、客戶名稱或 Email..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>
        {/* Export toolbar */}
        <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100">
          <input
            type="date"
            value={exportStartDate}
            onChange={(e) => setExportStartDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
            aria-label="匯出起始日期"
          />
          <span className="text-gray-400 text-sm">至</span>
          <input
            type="date"
            value={exportEndDate}
            onChange={(e) => setExportEndDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
            aria-label="匯出結束日期"
          />
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            匯出 CSV
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {searchQuery ? '找不到符合的訂單' : '尚無訂單'}
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  訂單編號
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  客戶
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  建立時間
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  金額
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  訂單狀態
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  付款狀態
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-medium text-gray-900">{order.orderNumber}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-gray-900">{order.userName || '-'}</div>
                    <div className="text-sm text-gray-500">{order.userEmail || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                    {new Date(order.createdAt).toLocaleDateString('zh-TW')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-900">
                    NT$ {order.totalAmount?.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        statusColors[order.status] || 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {statusLabels[order.status] || order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {order.paymentStatus ? (
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          paymentStatusColors[order.paymentStatus] || 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {paymentStatusLabels[order.paymentStatus] || order.paymentStatus}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => setEditingOrder(order)}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="更新狀態"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => (viewingId === order.id ? void detail.refetch() : setViewingId(order.id))}
                      disabled={detailLoading}
                      className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                      title="查看詳情"
                    >
                      {detailLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 分頁控制 */}
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">
            共 {pagination.total} 筆訂單，第 {pagination.currentPage} / {pagination.totalPages} 頁
            {searchQuery && `（目前頁面顯示 ${filteredOrders.length} 筆搜尋結果）`}
          </span>
          {/* 每頁筆數選擇器 */}
          <select
            value={pagination.limit}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="appearance-none border border-gray-300 rounded-lg pl-3 pr-8 py-1.5 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white bg-no-repeat bg-[right_0.75rem_center] bg-[length:1rem_1rem] bg-[url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22%236b7280%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%2F%3E%3C%2Fsvg%3E')]"
          >
            <option value={10}>10 筆/頁</option>
            <option value={20}>20 筆/頁</option>
            <option value={50}>50 筆/頁</option>
            <option value={100}>100 筆/頁</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button
            onClick={prevPage}
            disabled={pagination.currentPage <= 1 || isLoading}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            上一頁
          </button>
          <button
            onClick={nextPage}
            disabled={!pagination.hasMore || isLoading}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            下一頁
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 狀態更新 Modal */}
      {editingOrder && (
        <OrderStatusModal
          order={editingOrder}
          isOpen={!!editingOrder}
          isUpdating={isUpdating}
          onClose={() => setEditingOrder(null)}
          onSave={updateOrderStatus}
        />
      )}

      {/* 訂單詳情 Modal */}
      <OrderDetailModal
        order={detail.data ?? null}
        isOpen={!!viewingId && !detail.error}
        isLoading={detailLoading}
        onClose={() => setViewingId(null)}
      />
    </div>
  )
}
