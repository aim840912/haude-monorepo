/**
 * 門市據點相關型別 - 前後端共用
 */

export interface LocationImage {
  id: string
  locationId: string
  storageUrl: string
  filePath: string
  altText: string | null
  displayPosition: number
  size: string
  createdAt: string
  updatedAt: string
}

export interface Location {
  id: string
  name: string
  title: string | null
  address: string
  landmark: string | null
  phone: string | null
  lineId: string | null
  hours: string | null
  closedDays: string | null
  parking: string | null
  publicTransport: string | null
  features: string[]
  specialties: string[]
  /** Decimal columns arrive as strings, e.g. "23.5878" */
  lat: string | null
  lng: string | null
  image: string | null
  isMain: boolean
  isActive: boolean
  isDraft: boolean
  createdAt: string
  updatedAt: string
  /** Only some endpoints include these */
  images?: LocationImage[]
}

export interface CreateLocationData {
  name: string
  address: string
  title?: string
  landmark?: string
  phone?: string
  lineId?: string
  hours?: string
  closedDays?: string
  parking?: string
  publicTransport?: string
  features?: string[]
  specialties?: string[]
  /** null clears it */
  lat?: number | null
  lng?: number | null
  image?: string
  isMain?: boolean
  isActive?: boolean
}

export interface UpdateLocationData extends Partial<CreateLocationData> {
  /** Saving a draft sends false to turn it into a real entry */
  isDraft?: boolean
}
