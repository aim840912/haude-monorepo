'use client'

// 模組層級的 singleton（axios 實例 / Zustand store）：在 Server Component
// 匯入會變成同一個 Node 實例上所有並行請求共用，造成跨使用者資料外洩。
// 'use client' 讓它只能在瀏覽器端運行。
import type {
  CreateFarmTourBookingData,
  FarmTour,
  FarmTourBooking,
  Location,
  Schedule,
} from '@haude/types'
import axios from 'axios'
import { installSessionRefresh } from '@haude/client/session-refresh'
import { useAuthStore } from '../stores/authStore'
import { BROWSER_API_URL } from '@/lib/api-url'

export const api = axios.create({
  baseURL: BROWSER_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send httpOnly cookies automatically
})

// JWT is in httpOnly cookies (sent automatically). CSRF is enforced by the API's
// Origin check, so no token header is needed.

declare module 'axios' {
  interface AxiosRequestConfig {
    /**
     * Set on background requests that public pages make for remembered users.
     * If the session turns out to be dead, log out but leave the visitor there.
     */
    stayOnExpiredSession?: boolean
  }
}

function redirectToLogin() {
  const { pathname, search } = window.location
  if (pathname.endsWith('/login')) return
  window.location.href = `/login?from=${encodeURIComponent(pathname + search)}`
}

installSessionRefresh(api, {
  refreshUrl: `${BROWSER_API_URL}/auth/refresh`,
  onSessionDead: (request) => {
    useAuthStore.getState().logout()
    if (!request.stayOnExpiredSession) redirectToLogin()
  },
})

// API endpoints
export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),

  register: (email: string, password: string, name: string) =>
    api.post('/auth/register', { email, password, name }),

  me: () => api.get('/auth/me'),

  logout: () => api.post('/auth/logout'),
}

// Products API
export const productsApi = {
  // Public endpoints
  getAll: () => api.get('/products'),
  getById: (id: string) => api.get(`/products/${id}`),
  getCategories: () => api.get<string[]>('/products/categories'),

  // Admin endpoint (requires ADMIN role)
  getAllAdmin: () => api.get('/admin/products'),
}

// Orders API
export const ordersApi = {
  // User endpoints (requires authentication)
  getAll: (params?: { limit?: number; offset?: number }) =>
    api.get<{ orders: unknown[]; total: number; hasMore: boolean }>('/orders', { params }),
  getById: (id: string) => api.get(`/orders/${id}`),
  create: (data: {
    items: { productId: string; quantity: number }[]
    shippingAddress: {
      name: string
      phone: string
      street: string
      city: string
      postalCode: string
      country?: string
      notes?: string
    }
    paymentMethod?: string
    notes?: string
    discountCode?: string
  }) => api.post('/orders', data),
  cancel: (id: string, reason?: string) => api.patch(`/orders/${id}/cancel`, { reason }),
}

// Discounts API
export const discountsApi = {
  /**
   * 驗證折扣碼
   * @param code 折扣碼
   * @param subtotal 訂單小計
   */
  validate: (code: string, subtotal: number) =>
    api.get<{
      valid: boolean
      discountType?: 'PERCENTAGE' | 'FIXED'
      discountValue?: number
      discountAmount?: number
      code?: string
      description?: string
      message?: string
    }>(`/discounts/${encodeURIComponent(code)}/validate`, {
      params: { subtotal },
    }),
}

// Reviews API
export const reviewsApi = {
  /**
   * 取得產品評論
   */
  getProductReviews: (productId: string, limit = 10, offset = 0) =>
    api.get<{
      reviews: Array<{
        id: string
        productId: string
        isOwn: boolean
        userName: string
        rating: number
        title: string
        content: string
        isVerified: boolean
        createdAt: string
      }>
      total: number
      hasMore: boolean
    }>(`/products/${productId}/reviews`, { params: { limit, offset } }),

  /**
   * 取得產品評分統計
   */
  getReviewStats: (productId: string) =>
    api.get<{
      averageRating: number
      totalReviews: number
      ratingDistribution: {
        1: number
        2: number
        3: number
        4: number
        5: number
      }
    }>(`/products/${productId}/reviews/stats`),

  /**
   * 新增評論
   */
  create: (productId: string, data: { rating: number; title: string; content: string }) =>
    api.post(`/products/${productId}/reviews`, data),

  /**
   * 更新評論
   */
  update: (id: string, data: { rating?: number; title?: string; content?: string }) =>
    api.put(`/reviews/${id}`, data),

  /**
   * 刪除評論
   */
  delete: (id: string) => api.delete(`/reviews/${id}`),

  /**
   * 檢查評論資格
   * 需要登入，返回是否可以評論及原因
   */
  checkEligibility: (productId: string) =>
    api.get<{
      canReview: boolean
      purchaseStatus: 'delivered' | 'ordered' | 'not_purchased'
      hasReviewed: boolean
      message: string
    }>(`/products/${productId}/reviews/check-eligibility`, { stayOnExpiredSession: true }),
}

// Farm Tours API
export const farmToursApi = {
  getAll: () => api.get<FarmTour[]>('/farm-tours'),
  getById: (id: string) => api.get<FarmTour>(`/farm-tours/${id}`),

  // Authenticated endpoints
  createBooking: (data: CreateFarmTourBookingData) =>
    api.post<FarmTourBooking>('/farm-tours/bookings', data),
  getMyBookings: () => api.get<FarmTourBooking[]>('/farm-tours/bookings/my'),
  cancelBooking: (id: string) => api.patch(`/farm-tours/bookings/${id}/cancel`),
}

// Locations API
export const locationsApi = {
  getAll: () => api.get<Location[]>('/locations'),
}

// Schedules API
export const schedulesApi = {
  getAll: () => api.get<Schedule[]>('/schedules'),
  getUpcoming: () => api.get<Schedule[]>('/schedules/upcoming'),
  getByMonth: (year: number, month: number) =>
    api.get<Schedule[]>('/schedules/month', { params: { year, month } }),
}

// 前端付款方式到後端的映射
const paymentMethodMap: Record<string, string> = {
  CREDIT: 'CREDIT',
  VACC: 'ATM', // 前端用 VACC，後端 ECPay 用 ATM
  CVS: 'CVS',
}

// Social Posts API
export const socialPostsApi = {
  /**
   * 取得所有啟用的社群貼文（公開端點）
   */
  getAll: () =>
    api.get<
      Array<{
        id: string
        platform: 'facebook' | 'instagram'
        url: string
        title?: string
        sortOrder: number
        isActive: boolean
        createdAt: string
        updatedAt: string
      }>
    >('/social-posts'),
}

// Payments API
export const paymentsApi = {
  /**
   * 建立付款請求
   * 後端會生成加密的 TradeInfo 和 TradeSha，前端用這些資料提交表單到綠界
   */
  create: (orderId: string, paymentMethod?: string) =>
    api.post<{
      success: boolean
      data: {
        paymentId: string
        formData: {
          action: string // 綠界 API URL
          method: 'POST'
          fields: Record<string, string | number>
        }
      }
    }>('/payments/create', {
      orderId,
      paymentMethod: paymentMethod ? paymentMethodMap[paymentMethod] || paymentMethod : undefined,
    }),

  /**
   * 查詢付款狀態
   */
  getStatus: (orderId: string) =>
    api.get<{
      success: boolean
      data: {
        status: 'pending' | 'paid' | 'failed' | 'expired'
        payTime?: string
        tradeNo?: string
      }
    }>(`/payments/${orderId}/status`),
}

// Search API
export const searchApiReal = {
  /**
   * 全站搜尋
   */
  search: (params: {
    q: string
    type?: ('product' | 'farmTour' | 'location')[]
    category?: string[]
    minPrice?: number
    maxPrice?: number
    minRating?: number
    limit?: number
    offset?: number
  }) =>
    api.get<{
      results: Array<{
        id: string
        title: string
        description: string
        type: 'product' | 'farmTour' | 'location'
        url: string
        category?: string
        image?: string
        price?: number
        rating?: number
        relevanceScore: number
      }>
      total: number
      query: string
      processingTime: number
    }>('/search', { params }),

  /**
   * 搜尋建議（自動完成）
   */
  getSuggestions: (q: string) => api.get<string[]>('/search/suggestions', { params: { q } }),

  /**
   * 熱門搜尋
   */
  getTrending: () => api.get<string[]>('/search/trending'),
}
