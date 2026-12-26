import type { Location } from '@haude/types'

/** Null when the shop has no coordinates. The API sends them as decimal strings. */
export function getCoordinates(
  location: Pick<Location, 'lat' | 'lng'>
): { lat: number; lng: number } | null {
  if (!location.lat || !location.lng) return null
  return { lat: Number(location.lat), lng: Number(location.lng) }
}
