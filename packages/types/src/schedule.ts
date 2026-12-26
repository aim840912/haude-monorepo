/**
 * 擺攤行程相關型別 - 前後端共用
 */

export type ScheduleStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled'

export interface Schedule {
  id: string
  title: string
  location: string
  /** UTC-midnight timestamp of the calendar day, e.g. 2026-07-22T00:00:00.000Z */
  date: string
  /** e.g. 06:00-12:00 */
  time: string
  status: ScheduleStatus
  products: string[]
  description: string | null
  contact: string | null
  specialOffer: string | null
  weatherNote: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateScheduleData {
  title: string
  location: string
  date: string
  time: string
  status?: ScheduleStatus
  products?: string[]
  description?: string
  contact?: string
  specialOffer?: string
  weatherNote?: string
  isActive?: boolean
}

export type UpdateScheduleData = Partial<CreateScheduleData>
