import type { FarmTour } from '@/types/farm-tour'

const TAIWAN_OFFSET_MS = 8 * 60 * 60 * 1000

/**
 * Status to show customers. Nothing updates the stored status when a tour's
 * date passes, so a past tour counts as completed. The API refuses the booking
 * by the same rule: a tour can be booked through the end of its day in Taiwan.
 */
export function getTourStatus(tour: Pick<FarmTour, 'date' | 'status'>): FarmTour['status'] {
  if (tour.status === 'cancelled') return 'cancelled'
  const today = new Date(Date.now() + TAIWAN_OFFSET_MS).toISOString().slice(0, 10)
  return tour.date.slice(0, 10) < today ? 'completed' : tour.status
}
