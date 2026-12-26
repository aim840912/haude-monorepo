import { useApiQuery } from '../lib/use-api'

/** Images of the product, tour or location open in an editor */
export function useImages<T>(
  kind: 'products' | 'farm-tours' | 'locations',
  entityId: string | undefined,
  load: (entityId: string) => Promise<{ data: T[] }>
) {
  const { data, isLoading, error, refetch } = useApiQuery({
    queryKey: ['images', kind, entityId],
    load: () => load(entityId!),
    enabled: !!entityId,
    errorText: '載入圖片失敗',
  })
  return { images: data ?? [], isLoadingImages: isLoading, imagesError: error, reloadImages: refetch }
}
