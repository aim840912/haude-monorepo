import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  reportsApi,
  type CompareMode,
  type GroupBy,
} from '../services/api'
import { useApiQuery } from '../lib/use-api'

export interface ReportFilters {
  startDate: string
  endDate: string
  compareMode?: CompareMode
  groupBy: GroupBy
}

const PAGE_SIZE = 20

// 取得預設日期範圍（過去 30 天）
function getDefaultDateRange(): { startDate: string; endDate: string } {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - 30)

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  }
}

export function useReports() {
  const client = useQueryClient()
  // `filters` is what the form shows; `applied` is what the report shows
  const [filters, setFilters] = useState<ReportFilters>(() => ({
    ...getDefaultDateRange(),
    compareMode: undefined,
    groupBy: 'day',
  }))
  const [applied, setApplied] = useState(filters)
  const [page, setPage] = useState(1)

  const { startDate, endDate, compareMode, groupBy } = applied
  const range = { startDate, endDate }

  const summary = useApiQuery({
    queryKey: ['reports', 'summary', range, compareMode],
    load: () => reportsApi.getSummary({ ...range, compareMode }),
    errorText: '載入銷售摘要失敗',
    keepPrevious: true,
  })
  const trend = useApiQuery({
    queryKey: ['reports', 'trend', range, groupBy],
    load: () => reportsApi.getSalesTrend({ ...range, groupBy }),
    errorText: '載入銷售趨勢失敗',
    keepPrevious: true,
  })
  const detail = useApiQuery({
    queryKey: ['reports', 'detail', range, page],
    load: () => reportsApi.getSalesDetail({ ...range, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    errorText: '載入銷售明細失敗',
    keepPrevious: true,
  })

  const applyFilters = () => {
    setPage(1)
    if (JSON.stringify(filters) === JSON.stringify(applied)) {
      void client.invalidateQueries({ queryKey: ['reports'] })
    } else {
      setApplied(filters)
    }
  }

  return {
    summary: summary.data ?? null,
    trend: trend.data ?? [],
    detail: detail.data ?? null,
    filters,
    setFilters,
    applyFilters,
    page,
    setPage,
    pageSize: PAGE_SIZE,
    isLoading: summary.isFetching,
    isTrendLoading: trend.isFetching,
    isDetailLoading: detail.isFetching,
    error: summary.error,
  }
}
