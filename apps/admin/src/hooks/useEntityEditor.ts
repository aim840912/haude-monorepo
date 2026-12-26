import { useState } from 'react'
import type { ImageApiAdapter, ManagedImage } from '../components/ImageManager'
import logger from '../lib/logger'
import { useImages } from './useImages'

export interface EntityImagesApi extends ImageApiAdapter {
  getImages: (entityId: string) => Promise<{ data: ManagedImage[] }>
  deleteImage: (entityId: string, imageId: string) => Promise<unknown>
}

interface EntityEditorOptions<Data> {
  kind: 'products' | 'farm-tours' | 'locations'
  entity: { id: string; isDraft?: boolean }
  imagesApi: EntityImagesApi
  onUpdate: (id: string, data: Data) => Promise<boolean>
  onDelete: (id: string) => Promise<unknown>
  onClose: () => void
}

/**
 * Saving and cancelling for records with images (products, tours, locations).
 *
 * "New" creates a draft first, because an image can only be uploaded to a
 * record that exists. Images upload at once but are deleted on save, so:
 * - saving deletes the marked images, updates, and turns a draft into a record
 * - cancelling discards a draft whole; otherwise it deletes what was uploaded
 */
export function useEntityEditor<Data extends object>({
  kind,
  entity,
  imagesApi,
  onUpdate,
  onDelete,
  onClose,
}: EntityEditorOptions<Data>) {
  const isDraft = entity.isDraft === true
  const { images, isLoadingImages, imagesError, reloadImages } = useImages(kind, entity.id, imagesApi.getImages)
  const [uploadedIds, setUploadedIds] = useState<string[]>([])
  const [markedIds, setMarkedIds] = useState<string[]>([])
  const [isCancelling, setIsCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Returns the ids that could not be deleted */
  const deleteImages = async (ids: string[]) => {
    const results = await Promise.allSettled(ids.map((id) => imagesApi.deleteImage(entity.id, id)))
    return ids.filter((id, i) => {
      const result = results[i]
      if (result.status === 'fulfilled') return false
      logger.error(`刪除圖片 ${id} 失敗`, { error: result.reason })
      return true
    })
  }

  const save = async (data: Data) => {
    setError(null)

    if (markedIds.length > 0) {
      const failed = await deleteImages(markedIds)
      // Forget the deleted ones: deleting them again on a retry would fail
      setUploadedIds((ids) => ids.filter((id) => !markedIds.includes(id) || failed.includes(id)))
      setMarkedIds(failed)
      if (failed.length > 0) {
        void reloadImages()
        setError('部分圖片刪除失敗，請稍後再試')
        return
      }
    }

    if (await onUpdate(entity.id, { ...data, ...(isDraft && { isDraft: false }) })) {
      onClose()
    } else {
      void reloadImages()
      setError('儲存失敗，請稍後再試')
    }
  }

  const cancel = async () => {
    setIsCancelling(true)
    try {
      if (isDraft) await onDelete(entity.id)
      else await deleteImages(uploadedIds)
    } catch (err) {
      logger.error('刪除草稿失敗', { error: err })
    }
    onClose()
  }

  return {
    isDraft,
    error,
    setError,
    isCancelling,
    save,
    cancel,
    /** Props for <EntityImages> */
    images: {
      entityId: entity.id,
      imagesApi,
      images,
      isLoading: isLoadingImages,
      loadError: imagesError,
      onReload: reloadImages,
      pendingDeleteIds: markedIds,
      onImagesChange: (newIds: string[] = []) => {
        setUploadedIds((ids) => [...ids, ...newIds])
        void reloadImages()
      },
      onMarkForDelete: (id: string) => setMarkedIds((ids) => [...ids, id]),
      onRestoreImage: (id: string) => setMarkedIds((ids) => ids.filter((marked) => marked !== id)),
    },
  }
}
