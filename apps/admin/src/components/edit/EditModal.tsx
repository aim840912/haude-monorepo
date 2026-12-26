import { useId, type FormEvent, type ReactNode } from 'react'
import { Loader2, X } from 'lucide-react'

interface EditModalProps {
  title: string
  submitLabel: string
  error: string | null
  isSaving: boolean
  /** Undoing uploads or a draft before closing */
  isCancelling?: boolean
  onCancel: () => void
  onSubmit: () => void
  children: ReactNode
}

/**
 * Window around every edit form in the admin: title, error, buttons, closing by
 * the backdrop. All fields inside are disabled while saving, so they need no
 * `disabled` of their own.
 */
export function EditModal({
  title,
  submitLabel,
  error,
  isSaving,
  isCancelling = false,
  onCancel,
  onSubmit,
  children,
}: EditModalProps) {
  const titleId = useId()
  const isBusy = isSaving || isCancelling

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      // mousedown, not click: a drag that starts inside and ends outside must not close it
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBusy) onCancel()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 z-10 bg-white">
          <h2 id={titleId} className="text-lg font-semibold text-gray-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            aria-label="關閉"
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <fieldset disabled={isBusy} className="min-w-0 space-y-4 disabled:opacity-60">
            {children}
          </fieldset>

          {/* Next to the button that caused it: the top of a long form is scrolled out of view */}
          {error && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              {isCancelling && <Loader2 className="w-4 h-4 animate-spin" />}
              {isCancelling ? '清理中...' : '取消'}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSaving ? '儲存中...' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
