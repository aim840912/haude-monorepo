import type { FarmTourStatus, ScheduleStatus } from '@haude/types'

type EventStatus = FarmTourStatus | ScheduleStatus

const TAIWAN_OFFSET_MS = 8 * 60 * 60 * 1000

/**
 * Status to show for a tour or market day. Nothing updates the stored status
 * when the date passes, so a past one counts as completed. The API refuses
 * bookings by the same rule: open through the end of the day in Taiwan.
 */
export function getEventStatus(event: { date: string; status: EventStatus }): EventStatus {
  if (event.status === 'cancelled') return 'cancelled'
  const today = new Date(Date.now() + TAIWAN_OFFSET_MS).toISOString().slice(0, 10)
  return event.date.slice(0, 10) < today ? 'completed' : event.status
}
