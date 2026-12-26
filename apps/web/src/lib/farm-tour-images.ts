import type { FarmTour } from '@haude/types'

/**
 * Photos of a tour, cover first; empty when it has none. The admin uploads to
 * `images`; `imageUrl` is only set on older tours.
 */
export function getTourImages(tour: Pick<FarmTour, 'images' | 'imageUrl'>): string[] {
  if (tour.images?.length) return tour.images.map((image) => image.storageUrl)
  return tour.imageUrl ? [tour.imageUrl] : []
}
