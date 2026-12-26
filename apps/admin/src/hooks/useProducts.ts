import type { UpdateProductData } from '@haude/types'
import { productsApi } from '../services/api'
import { useApiMutation, useApiQuery } from '../lib/use-api'

const KEY = ['products']

export function useProducts() {
  const { data, isLoading, error, refetch } = useApiQuery({
    queryKey: [...KEY, 'admin'],
    load: productsApi.getAllAdmin,
    errorText: '載入產品失敗',
  })
  // No refresh: the page opens the draft in the editor and reloads once it is saved or discarded
  const draft = useApiMutation({ send: () => productsApi.createDraft(), errorText: '建立草稿失敗' })
  const update = useApiMutation({
    send: ({ id, data }: { id: string; data: UpdateProductData }) => productsApi.update(id, data),
    refresh: [KEY],
    errorText: '更新失敗',
  })
  const remove = useApiMutation({
    send: (id: string) => productsApi.delete(id),
    refresh: [KEY],
    refreshOnError: true, // a draft whose delete failed must still show up in the list
    errorText: '刪除失敗',
  })

  return {
    products: data ?? [],
    isLoading,
    error,
    refetch,
    createDraft: async () => {
      const result = await draft.submit(undefined)
      return result.ok ? result.data : null
    },
    updateProduct: async (id: string, data: UpdateProductData) => (await update.submit({ id, data })).ok,
    deleteProduct: async (id: string): Promise<{ success: boolean; error?: string }> => {
      const result = await remove.submit(id)
      return result.ok ? { success: true } : { success: false, error: result.error }
    },
    isCreating: draft.isPending,
    isUpdating: update.isPending,
    isDeleting: remove.isPending,
  }
}
