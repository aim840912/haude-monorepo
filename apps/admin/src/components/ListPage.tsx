import type { ReactNode } from 'react'
import { Loader2, Plus, RefreshCw, Search } from 'lucide-react'

export function PageLoading() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600" />
    </div>
  )
}

export function PageError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
      <p className="text-red-600 mb-4">{message}</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
      >
        <RefreshCw className="w-4 h-4" />
        重試
      </button>
    </div>
  )
}

interface ListPageProps {
  title: string
  isLoading: boolean
  error: string | null
  onRefresh: () => void
  create: { label: string; onClick: () => void; isPending?: boolean; error?: string | null }
  /** Between the heading and the table */
  intro?: ReactNode
  search?: { value: string; onChange: (value: string) => void; placeholder: string }
  /** Table headings; the last one is aligned right, over the row's buttons */
  columns: string[]
  isEmpty: boolean
  emptyText: string
  /** Table rows */
  children: ReactNode
  /** Below the table: counts, windows */
  footer?: ReactNode
}

/** A management page: heading, refresh, create button, search box and a table */
export function ListPage({
  title,
  isLoading,
  error,
  onRefresh,
  create,
  intro,
  search,
  columns,
  isEmpty,
  emptyText,
  children,
  footer,
}: ListPageProps) {
  if (isLoading) return <PageLoading />
  if (error) return <PageError message={error} onRetry={onRefresh} />

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="p-2 text-gray-600 hover:text-green-600 hover:bg-gray-100 rounded-lg"
            title="重新整理"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
          <button
            onClick={create.onClick}
            disabled={create.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {create.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
            {create.isPending ? '準備中...' : create.label}
          </button>
        </div>
      </div>

      {create.error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {create.error}
        </p>
      )}

      {intro}

      {search && (
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
              placeholder={search.placeholder}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {isEmpty ? (
          <div className="text-center py-12 text-gray-500">{emptyText}</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {columns.map((column, i) => (
                  <th
                    key={column}
                    className={`px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${
                      i === columns.length - 1 ? 'text-right' : 'text-left'
                    }`}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">{children}</tbody>
          </table>
        )}
      </div>

      {footer}
    </div>
  )
}
