/**
 * 農場體驗相關型別 - 前後端共用
 */

export type FarmTourStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled'

/** Also used for market days, which have the same statuses */
export const EVENT_STATUS_LABELS: Record<FarmTourStatus, string> = {
  upcoming: '即將開始',
  ongoing: '進行中',
  completed: '已結束',
  cancelled: '已取消',
}

export type FarmTourType = 'harvest' | 'workshop' | 'tour' | 'tasting'

export const FARM_TOUR_TYPE_LABELS: Record<FarmTourType, string> = {
  harvest: '採收體驗',
  workshop: '手作工坊',
  tour: '農場導覽',
  tasting: '品茗體驗',
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled'

export interface FarmTourImage {
  id: string
  farmTourId: string
  storageUrl: string
  filePath: string
  altText: string | null
  displayPosition: number
  size: string
  createdAt: string
  updatedAt: string
}

export interface FarmTour {
  id: string
  name: string
  description: string
  /** UTC-midnight timestamp of the calendar day, e.g. 2026-07-26T00:00:00.000Z */
  date: string
  /** HH:mm */
  startTime: string
  endTime: string
  price: number
  maxParticipants: number
  currentParticipants: number
  location: string
  imageUrl: string | null
  status: FarmTourStatus
  type: FarmTourType
  tags: string[]
  isActive: boolean
  isDraft: boolean
  createdAt: string
  updatedAt: string
  /** Uploaded photos in display order; only the public endpoints include them */
  images?: FarmTourImage[]
}

export interface FarmTourBooking {
  id: string
  tourId: string
  userId: string
  participants: number
  contactName: string
  contactPhone: string
  notes: string | null
  status: BookingStatus
  createdAt: string
  updatedAt: string
}

/** Admin list only: public endpoints must never include bookings (customer data) */
export interface FarmTourWithBookings extends FarmTour {
  bookings: FarmTourBooking[]
}

export interface CreateFarmTourData {
  name: string
  description: string
  date: string
  startTime: string
  endTime: string
  price: number
  maxParticipants: number
  location: string
  imageUrl?: string
  status?: FarmTourStatus
  type?: FarmTourType
  tags?: string[]
  isActive?: boolean
}

export interface UpdateFarmTourData extends Partial<CreateFarmTourData> {
  /** Saving a draft sends false to turn it into a real entry */
  isDraft?: boolean
}

export interface CreateFarmTourBookingData {
  tourId: string
  participants: number
  contactName: string
  contactPhone: string
  notes?: string
}
