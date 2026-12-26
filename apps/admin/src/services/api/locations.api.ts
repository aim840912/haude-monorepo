import type { Location, LocationImage, UpdateLocationData } from '@haude/types'
import { api } from './client'
import type { UploadUrlResponse } from './products.api'

// ==================== Locations API ====================
// 門市據點管理

export const locationsApi = {
  getAllAdmin: () => api.get<Location[]>('/admin/locations'),
  createDraft: () => api.post<Location>('/admin/locations/draft'),
  update: (id: string, data: UpdateLocationData) => api.put<Location>(`/admin/locations/${id}`, data),
  delete: (id: string) => api.delete(`/admin/locations/${id}`),
}

// ==================== Location Images API ====================

export const locationImagesApi = {
  // 取得據點的所有圖片
  getImages: (locationId: string) =>
    api.get<LocationImage[]>(`/admin/locations/${locationId}/images`),

  // 取得上傳 URL（用於前端直傳到 Supabase）
  getUploadUrl: (locationId: string, fileName: string) =>
    api.post<UploadUrlResponse>(`/admin/locations/${locationId}/images/upload-url`, {
      fileName,
    }),

  // 新增圖片記錄（上傳完成後呼叫）
  addImage: (
    locationId: string,
    data: {
      storageUrl: string
      filePath: string
      altText?: string
      displayPosition?: number
      size?: 'thumbnail' | 'medium' | 'large'
    }
  ) => api.post<LocationImage>(`/admin/locations/${locationId}/images`, data),

  // 更新圖片資訊
  updateImage: (
    locationId: string,
    imageId: string,
    data: {
      altText?: string
      displayPosition?: number
    }
  ) => api.put<LocationImage>(`/admin/locations/${locationId}/images/${imageId}`, data),

  // 刪除圖片
  deleteImage: (locationId: string, imageId: string) =>
    api.delete(`/admin/locations/${locationId}/images/${imageId}`),

  // 重新排序圖片
  reorderImages: (locationId: string, imageIds: string[]) =>
    api.put<LocationImage[]>(`/admin/locations/${locationId}/images/reorder`, {
      imageIds,
    }),
}
