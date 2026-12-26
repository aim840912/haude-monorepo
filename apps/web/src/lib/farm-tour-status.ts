import type { FarmTour } from '@/types/farm-tour'

const TAIWAN_OFFSET_MS = 8 * 60 * 60 * 1000

/** The tour's calendar day (YYYY-MM-DD). The API sends it as a UTC-midnight timestamp. */
export function getTourDay(date: string): string {
  return date.slice(0, 10)
}

/**
 * Built by hand, not with toLocaleDateString: Node and Chrome space the weekday
 * differently, which breaks hydration on the server-rendered detail page.
 */
export function formatTourDate(date: string): string {
  const [year, month, day] = getTourDay(date).split('-').map(Number)
  const weekday = '日一二三四五六'[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${year}年${month}月${day}日（${weekday}）`
}

/**
 * Status to show customers. Nothing updates the stored status when a tour's
 * date passes, so a past tour counts as completed. The API refuses the booking
 * by the same rule: a tour can be booked through the end of its day in Taiwan.
 */
export function getTourStatus(tour: Pick<FarmTour, 'date' | 'status'>): FarmTour['status'] {
  if (tour.status === 'cancelled') return 'cancelled'
  const today = new Date(Date.now() + TAIWAN_OFFSET_MS).toISOString().slice(0, 10)
  return getTourDay(tour.date) < today ? 'completed' : tour.status
}
