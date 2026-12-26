import type { UpdateFarmTourData } from '@haude/types'
import { farmToursApi } from '../services/api'
import { useApiMutation, useApiQuery } from '../lib/use-api'

const KEY = ['farm-tours']

export function useFarmTours() {
  const { data, isLoading, error, refetch } = useApiQuery({
    queryKey: KEY,
    load: farmToursApi.getAllAdmin,
    errorText: '載入觀光果園活動失敗',
  })
  // No refresh: the page opens the draft in the editor and reloads once it is saved or discarded
  const draft = useApiMutation({ send: () => farmToursApi.createDraft(), errorText: '建立草稿失敗' })
  const update = useApiMutation({
    send: ({ id, data }: { id: string; data: UpdateFarmTourData }) => farmToursApi.update(id, data),
    refresh: [KEY],
    errorText: '更新失敗',
  })
  const remove = useApiMutation({
    send: (id: string) => farmToursApi.delete(id),
    refresh: [KEY],
    refreshOnError: true, // a draft whose delete failed must still show up in the list
    errorText: '刪除失敗',
  })

  return {
    farmTours: data ?? [],
    isLoading,
    error,
    refetch,
    createDraft: async () => {
      const result = await draft.submit(undefined)
      return result.ok ? result.data : null
    },
    updateFarmTour: async (id: string, data: UpdateFarmTourData) => (await update.submit({ id, data })).ok,
    deleteFarmTour: async (id: string) => (await remove.submit(id)).ok,
    isUpdating: update.isPending,
    isDeleting: remove.isPending,
  }
}
