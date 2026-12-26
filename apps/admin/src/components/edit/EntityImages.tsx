import type { ComponentProps } from 'react'
import { Loader2 } from 'lucide-react'
import { ImageManager } from '../ImageManager'

interface EntityImagesProps extends Omit<ComponentProps<typeof ImageManager>, 'label'> {
  label: string
  isLoading: boolean
  loadError: string | null
  onReload: () => void
}

/** Image section of an edit form. Pass `images` from useEntityEditor. */
export function EntityImages({ label, isLoading, loadError, onReload, ...manager }: EntityImagesProps) {
  return (
    <div className="pt-4 border-t border-gray-200">
      <p className="text-sm font-medium text-gray-700 mb-3">{label}</p>
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">載入圖片中...</span>
        </div>
      ) : loadError ? (
        <p role="alert" className="py-4 text-sm text-red-600">
          {loadError}，原有的圖片沒有遺失。
          <button type="button" onClick={onReload} className="ml-2 underline">
            重試
          </button>
        </p>
      ) : (
        <ImageManager label={label} {...manager} />
      )}
    </div>
  )
}
