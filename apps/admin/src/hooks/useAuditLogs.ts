import { isAxiosError } from 'axios'
import { auditLogsApi, type AuditLogFilters } from '../services/api'
import type { AuditLogMeta } from '../lib/audit-format'
import { apiErrorMessage, useApiQuery } from '../lib/use-api'

export interface AuditOperator {
  id: string
  name: string
  email: string
  role: string
}

export interface AuditLogEntry {
  id: string
  operatorId: string
  action: string
  resource: string
  resourceId: string | null
  summary: string | null
  metadata: AuditLogMeta | null
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
  operator: AuditOperator
  /** 紀錄沒存名稱時，API 依 ID 查到的現在名稱 */
  currentLabel?: string
  /** 有查詢方式但對象已不存在 */
  targetMissing?: boolean
}

export function useAuditLogs(filters: AuditLogFilters) {
  const { data, isFetching, cause, refetch } = useApiQuery({
    queryKey: ['audit-logs', 'list', filters],
    load: () => auditLogsApi.getAll(filters),
    errorText: '載入操作紀錄失敗',
    keepPrevious: true,
  })
  const forbidden = isAxiosError(cause) && cause.response?.status === 403

  return {
    logs: data?.data ?? [],
    total: data?.total ?? 0,
    isLoading: isFetching,
    error: forbidden
      ? '只有管理員可以查看操作紀錄'
      : cause
        ? apiErrorMessage(cause, '載入操作紀錄失敗')
        : null,
    refetch,
  }
}

export function useAuditOperators() {
  const { data } = useApiQuery({
    queryKey: ['audit-logs', 'operators'],
    load: auditLogsApi.getOperators,
    errorText: '載入操作者失敗',
  })
  return data ?? []
}
