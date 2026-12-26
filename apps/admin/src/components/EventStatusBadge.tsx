import { getEventStatus } from '@haude/client/event-status'
import { EVENT_STATUS_DISPLAY } from '@haude/client/status-display'
import type { FarmTourStatus } from '@haude/types'

interface EventStatusBadgeProps {
  event: { date: string; status: FarmTourStatus; isActive: boolean; isDraft?: boolean }
}

const DRAFT = { label: '草稿', color: 'bg-amber-100 text-amber-800' }
const UNLISTED = { label: '已下架', color: 'bg-gray-200 text-gray-700' }

/**
 * One badge answering "what do customers see?". Showing the event's status next
 * to "unlisted" read as a contradiction (upcoming, yet taken down).
 */
export function EventStatusBadge({ event }: EventStatusBadgeProps) {
  const { label, color } = event.isDraft
    ? DRAFT
    : !event.isActive
      ? UNLISTED
      : EVENT_STATUS_DISPLAY[getEventStatus(event)]
  return <span className={`px-2 py-1 text-xs font-medium rounded-full ${color}`}>{label}</span>
}
