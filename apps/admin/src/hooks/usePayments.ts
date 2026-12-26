import type { PaymentStatus } from '@haude/types'
import { paymentsApi } from '../services/api'
import { useApiQuery } from '../lib/use-api'

export interface Payment {
  id: string
  merchantOrderNo: string
  tradeNo: string | null
  status: PaymentStatus
  amount: number
  paymentType: string
  payTime: string | null
  createdAt: string
  orderNumber: string
  userName: string | null
  userEmail: string | null
}

export interface PaymentLog {
  id: string
  merchantOrderNo: string
  logType: string
  verified: boolean
  processed: boolean
  ipAddress: string | null
  createdAt: string
  paymentStatus: PaymentStatus | null
}

export interface PaymentStats {
  totalPayments: number
  paidPayments: number
  pendingPayments: number
  failedPayments: number
  refundedPayments: number
  totalAmount: number
  totalRefunded: number
  verificationFailures: number
}

export function usePayments() {
  const { data, ...query } = useApiQuery({
    queryKey: ['payments', 'list'],
    load: () => paymentsApi.getAll(100, 0),
    errorText: '載入付款記錄失敗',
  })
  return { ...query, payments: data?.data ?? [], total: data?.total ?? 0 }
}

export function usePaymentLogs() {
  const { data, ...query } = useApiQuery({
    queryKey: ['payments', 'logs'],
    load: () => paymentsApi.getLogs(100, 0),
    errorText: '載入付款日誌失敗',
  })
  return { ...query, logs: data?.data ?? [], total: data?.total ?? 0 }
}

export function usePaymentStats() {
  const { data, ...query } = useApiQuery({
    queryKey: ['payments', 'stats'],
    load: paymentsApi.getStats,
    errorText: '載入統計失敗',
  })
  return { ...query, stats: data ?? null }
}
