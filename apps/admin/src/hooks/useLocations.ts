import type { UpdateLocationData } from '@haude/types'
import { locationsApi } from '../services/api'
import { useApiMutation, useApiQuery } from '../lib/use-api'

const KEY = ['locations']

export function useLocations() {
  const { data, isLoading, error, refetch } = useApiQuery({
    queryKey: KEY,
    load: locationsApi.getAllAdmin,
    errorText: '載入門市據點失敗',
  })
  // No refresh: the page opens the draft in the editor and reloads once it is saved or discarded
  const draft = useApiMutation({ send: () => locationsApi.createDraft(), errorText: '建立草稿失敗' })
  const update = useApiMutation({
    send: ({ id, data }: { id: string; data: UpdateLocationData }) => locationsApi.update(id, data),
    refresh: [KEY],
    errorText: '更新失敗',
  })
  const remove = useApiMutation({
    send: (id: string) => locationsApi.delete(id),
    refresh: [KEY],
    refreshOnError: true, // a draft whose delete failed must still show up in the list
    errorText: '刪除失敗',
  })

  return {
    locations: data ?? [],
    isLoading,
    error,
    refetch,
    createDraft: async () => {
      const result = await draft.submit(undefined)
      return result.ok ? result.data : null
    },
    updateLocation: async (id: string, data: UpdateLocationData) => (await update.submit({ id, data })).ok,
    deleteLocation: async (id: string) => (await remove.submit(id)).ok,
    isUpdating: update.isPending,
    isDeleting: remove.isPending,
  }
}
