'use client'

// 模組層級的 singleton（axios 實例 / Zustand store）：在 Server Component
// 匯入會變成同一個 Node 實例上所有並行請求共用，造成跨使用者資料外洩。
// 'use client' 讓它只能在瀏覽器端運行。
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '@/services/api'
import { isAuthenticated } from '@/stores/authStore'
import type { Product } from '@haude/types'
import logger from '@/lib/logger'

// Per-line cap, same as the API cart and order DTOs (@Max(99)); stock alone
// let a guest cart exceed it and checkout then failed with a bare 400.
const MAX_LINE_QUANTITY = 99

// Local cart expires after 14 days of inactivity
const CART_TTL_MS = 14 * 24 * 60 * 60 * 1000

export interface CartItem {
  id: string
  productId: string
  name: string
  price: number
  quantity: number
  image?: string
  maxQuantity: number
}

interface CartState {
  items: CartItem[]
  isLoaded: boolean
  isLoading: boolean
  lastUpdatedAt: number | null

  // Actions
  addItem: (product: Product, quantity?: number) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  updateQuantity: (productId: string, quantity: number) => Promise<void>
  clearCart: () => Promise<void>
  getItemQuantity: (productId: string) => number

  // 後端同步
  syncWithBackend: () => Promise<void>
  mergeLocalToBackend: () => Promise<void>

  // Computed values
  totalItems: number
  totalPrice: number
}

// 轉換 API 回傳的購物車資料
// 注意：isAuthenticated 已從 authStore 統一導入，確保認證檢查邏輯一致
const mapApiCartToItems = (apiCart: {
  items: Array<{
    id: string
    productId: string
    quantity: number
    product: {
      id: string
      name: string
      price: number
      stock: number
      image: string | null
    }
  }>
}): CartItem[] => {
  return apiCart.items.map(item => ({
    id: item.id,
    productId: item.productId,
    name: item.product.name,
    price: item.product.price,
    quantity: item.quantity,
    image: item.product.image || undefined,
    maxQuantity: Math.min(item.product.stock, MAX_LINE_QUANTITY),
  }))
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoaded: false,
      isLoading: false,
      lastUpdatedAt: null,

      /**
       * 新增商品到購物車
       */
      addItem: async (product, quantity = 1) => {
        // 取得圖片和庫存
        const imageUrl = product.images[0]?.storageUrl
        const stock = product.stock

        // 未登入：本地儲存
        const addLocally = () => {
          const { items } = get()
          const existingIndex = items.findIndex(item => item.productId === product.id)

          const cartItem: CartItem = {
            id: product.id, // 本地模式使用 productId 作為 id
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: Math.min(quantity, stock, MAX_LINE_QUANTITY),
            image: imageUrl,
            maxQuantity: Math.min(stock, MAX_LINE_QUANTITY),
          }

          if (existingIndex >= 0) {
            const updatedItems = [...items]
            const newQuantity = Math.min(
              updatedItems[existingIndex].quantity + quantity,
              cartItem.maxQuantity
            )
            updatedItems[existingIndex] = {
              ...updatedItems[existingIndex],
              quantity: newQuantity,
            }
            set({ items: updatedItems, lastUpdatedAt: Date.now() })
          } else {
            set({ items: [...items, cartItem], lastUpdatedAt: Date.now() })
          }
        }

        if (isAuthenticated()) {
          // 已登入：呼叫後端 API
          try {
            set({ isLoading: true })
            const { data } = await api.post('/cart/items', {
              productId: product.id,
              quantity,
            })
            set({ items: mapApiCartToItems(data), isLoading: false })
          } catch (error) {
            // The session had expired: the API client has logged out and is opening the
            // login page. Keep the item here; it is merged into the account after login.
            if (!isAuthenticated()) {
              set({ isLoading: false })
              addLocally()
              return
            }
            logger.error('加入購物車失敗', { error })
            set({ isLoading: false })
            throw error
          }
        } else {
          addLocally()
        }
      },

      /**
       * 從購物車移除商品
       */
      removeItem: async (productId) => {
        if (isAuthenticated()) {
          try {
            set({ isLoading: true })
            const { data } = await api.delete(`/cart/items/${productId}`)
            set({ items: mapApiCartToItems(data), isLoading: false })
          } catch (error) {
            // 404 means item doesn't exist in backend (local/backend desync)
            // Still remove it locally so the user can proceed
            const axiosError = error as { response?: { status?: number } }
            if (axiosError?.response?.status === 404) {
              set(state => ({
                items: state.items.filter(item => item.productId !== productId),
                isLoading: false,
                lastUpdatedAt: Date.now(),
              }))
              return
            }
            logger.error('移除商品失敗', { error })
            set({ isLoading: false })
            throw error
          }
        } else {
          set(state => ({
            items: state.items.filter(item => item.productId !== productId),
            lastUpdatedAt: Date.now(),
          }))
        }
      },

      /**
       * 更新購物車商品數量
       */
      updateQuantity: async (productId, quantity) => {
        if (quantity <= 0) {
          return get().removeItem(productId)
        }

        if (isAuthenticated()) {
          try {
            set({ isLoading: true })
            const { data } = await api.put(`/cart/items/${productId}`, { quantity })
            set({ items: mapApiCartToItems(data), isLoading: false })
          } catch (error) {
            // 404 means item doesn't exist in backend (local/backend desync)
            // Remove phantom item from local state
            const axiosError = error as { response?: { status?: number } }
            if (axiosError?.response?.status === 404) {
              set(state => ({
                items: state.items.filter(item => item.productId !== productId),
                isLoading: false,
                lastUpdatedAt: Date.now(),
              }))
              return
            }
            logger.error('更新數量失敗', { error })
            set({ isLoading: false })
            throw error
          }
        } else {
          set(state => ({
            items: state.items.map(item =>
              item.productId === productId
                ? { ...item, quantity: Math.min(quantity, item.maxQuantity) }
                : item
            ),
            lastUpdatedAt: Date.now(),
          }))
        }
      },

      /**
       * 清空購物車
       */
      clearCart: async () => {
        if (isAuthenticated()) {
          try {
            set({ isLoading: true })
            await api.delete('/cart')
            set({ items: [], isLoading: false })
          } catch (error) {
            logger.error('清空購物車失敗', { error })
            set({ isLoading: false })
            throw error
          }
        } else {
          set({ items: [], lastUpdatedAt: null })
        }
      },

      /**
       * 取得指定商品在購物車中的數量
       */
      getItemQuantity: (productId) => {
        const item = get().items.find(i => i.productId === productId)
        return item?.quantity ?? 0
      },

      /**
       * 從後端同步購物車資料
       */
      syncWithBackend: async () => {
        if (!isAuthenticated()) return

        try {
          set({ isLoading: true })
          const { data } = await api.get('/cart')
          set({ items: mapApiCartToItems(data), isLoading: false, isLoaded: true })
        } catch (error) {
          logger.error('同步購物車失敗', { error })
          set({ isLoading: false, isLoaded: true })
        }
      },

      /**
       * 登入後：將本地購物車合併到後端
       */
      mergeLocalToBackend: async () => {
        if (!isAuthenticated()) return

        const { items } = get()
        if (items.length === 0) {
          // 沒有本地購物車，直接從後端同步
          return get().syncWithBackend()
        }

        try {
          set({ isLoading: true })

          // 將每個本地商品加到後端購物車
          for (const item of items) {
            try {
              await api.post('/cart/items', {
                productId: item.productId,
                quantity: item.quantity,
              })
            } catch {
              // 單一商品失敗不中斷整體流程
              logger.warn(`合併商品 ${item.name} 失敗`)
            }
          }

          // 同步最新資料
          await get().syncWithBackend()
        } catch (error) {
          logger.error('合併購物車失敗', { error })
          set({ isLoading: false })
        }
      },

      // 注意：totalItems 和 totalPrice 改用 selector hooks (useTotalItems, useTotalPrice)
      // 不在 store 中使用 getter，因為會與 persist middleware 的 merge 功能衝突
      totalItems: 0,
      totalPrice: 0,
    }),
    {
      name: 'cart-storage',
      partialize: (state) => ({
        items: state.items,
        lastUpdatedAt: state.lastUpdatedAt,
      }),
      merge: (persisted, current) => {
        const persistedState = persisted as { items?: CartItem[]; lastUpdatedAt?: number | null } | undefined

        // Discard local cart if inactive for more than 14 days
        const lastUpdated = persistedState?.lastUpdatedAt
        const isExpired = lastUpdated != null && Date.now() - lastUpdated > CART_TTL_MS

        return {
          ...current,
          items: isExpired ? [] : (persistedState?.items ?? []),
          lastUpdatedAt: isExpired ? null : (lastUpdated ?? null),
        }
      },
    }
  )
)

// Selector hooks for computed values
export const useTotalItems = () => useCartStore(state =>
  state.items.reduce((sum, item) => sum + item.quantity, 0)
)

export const useTotalPrice = () => useCartStore(state =>
  state.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
)
