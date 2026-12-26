/**
 * How order, payment and event statuses and member levels look on screen. Names come
 * from @haude/types, which the API uses too. A new status only needs an entry
 * there and here; both fail type-check until it has one.
 */
import {
  Award,
  CheckCircle,
  Clock,
  Crown,
  Package,
  Star,
  Truck,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import {
  EVENT_STATUS_LABELS,
  MEMBER_LEVEL_NAMES,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type FarmTourStatus,
  type MemberLevel,
  type OrderStatus,
  type PaymentStatus,
} from '@haude/types'

interface StatusDisplay {
  label: string
  /** Badge background and text */
  color: string
}

const order = (status: OrderStatus, icon: LucideIcon, color: string, chartColor: string) => ({
  label: ORDER_STATUS_LABELS[status],
  icon,
  color,
  chartColor,
})

export const ORDER_STATUS_DISPLAY: Record<
  OrderStatus,
  StatusDisplay & { icon: LucideIcon; chartColor: string }
> = {
  pending: order('pending', Clock, 'bg-yellow-100 text-yellow-800', '#fbbf24'),
  confirmed: order('confirmed', CheckCircle, 'bg-blue-100 text-blue-800', '#3b82f6'),
  processing: order('processing', Package, 'bg-indigo-100 text-indigo-800', '#6366f1'),
  shipped: order('shipped', Truck, 'bg-purple-100 text-purple-800', '#a855f7'),
  delivered: order('delivered', CheckCircle, 'bg-green-100 text-green-800', '#22c55e'),
  cancelled: order('cancelled', XCircle, 'bg-gray-100 text-gray-800', '#6b7280'),
  refunded: order('refunded', XCircle, 'bg-red-100 text-red-800', '#ef4444'),
}

const payment = (status: PaymentStatus, color: string) => ({
  label: PAYMENT_STATUS_LABELS[status],
  color,
})

export const PAYMENT_STATUS_DISPLAY: Record<PaymentStatus, StatusDisplay> = {
  pending: payment('pending', 'bg-yellow-100 text-yellow-800'),
  paid: payment('paid', 'bg-green-100 text-green-800'),
  failed: payment('failed', 'bg-red-100 text-red-800'),
  refunded: payment('refunded', 'bg-purple-100 text-purple-800'),
  expired: payment('expired', 'bg-gray-100 text-gray-800'),
}

const event = (status: FarmTourStatus, color: string) => ({
  label: EVENT_STATUS_LABELS[status],
  color,
})

/** Tours and market days. Pass the status from getEventStatus(), not the stored one */
export const EVENT_STATUS_DISPLAY: Record<FarmTourStatus, StatusDisplay> = {
  upcoming: event('upcoming', 'bg-blue-100 text-blue-800'),
  ongoing: event('ongoing', 'bg-green-100 text-green-800'),
  completed: event('completed', 'bg-gray-100 text-gray-700'),
  cancelled: event('cancelled', 'bg-red-100 text-red-800'),
}

const level = (name: MemberLevel, icon: LucideIcon, bgColor: string, textColor: string, borderColor: string) => ({
  name: MEMBER_LEVEL_NAMES[name],
  icon,
  bgColor,
  textColor,
  borderColor,
})

/** Discounts and other benefits are not here: they come from the API's level config */
export const MEMBER_LEVEL_DISPLAY: Record<
  MemberLevel,
  { name: string; icon: LucideIcon; bgColor: string; textColor: string; borderColor: string }
> = {
  NORMAL: level('NORMAL', Star, 'bg-gray-100', 'text-gray-700', 'border-gray-200'),
  BRONZE: level('BRONZE', Award, 'bg-amber-100', 'text-amber-700', 'border-amber-200'),
  SILVER: level('SILVER', Award, 'bg-slate-100', 'text-slate-700', 'border-slate-300'),
  GOLD: level('GOLD', Crown, 'bg-yellow-100', 'text-yellow-700', 'border-yellow-300'),
}
