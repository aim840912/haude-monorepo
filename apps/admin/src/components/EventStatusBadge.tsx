import { getEventStatus } from '@haude/client/event-status'
import type { FarmTourStatus } from '@haude/types'

interface EventStatusBadgeProps {
  event: { date: string; status: FarmTourStatus; isActive: boolean; isDraft?: boolean }
}

const BADGES = {
  draft: ['草稿', 'bg-amber-100 text-amber-800'],
  unlisted: ['已下架', 'bg-gray-200 text-gray-700'],
  cancelled: ['已取消', 'bg-red-100 text-red-800'],
  completed: ['已結束', 'bg-gray-100 text-gray-500'],
  ongoing: ['進行中', 'bg-green-100 text-green-800'],
  upcoming: ['即將開始', 'bg-blue-100 text-blue-800'],
} as const

/**
 * One badge answering "what do customers see?". Showing the event's status next
 * to "unlisted" read as a contradiction (upcoming, yet taken down).
 */
export function EventStatusBadge({ event }: EventStatusBadgeProps) {
  const key = event.isDraft ? 'draft' : !event.isActive ? 'unlisted' : getEventStatus(event)
  const [label, style] = BADGES[key]
  return <span className={`px-2 py-1 text-xs font-medium rounded-full ${style}`}>{label}</span>
}
