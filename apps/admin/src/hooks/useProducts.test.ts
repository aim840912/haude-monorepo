/**
 * Admin 產品 Hooks 單元測試
 *
 * 測試功能：
 * - useProducts：產品列表與 CRUD 操作
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'

// Mock API
vi.mock('../services/api', () => ({
  productsApi: {
    getAll: vi.fn(),
    getAllAdmin: vi.fn(),
    createDraft: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

// Mock logger
vi.mock('../lib/logger', () => ({
  default: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
}))

import { useProducts } from './useProducts'
import { createQueryWrapper } from '../test/query-wrapper'
import { productsApi } from '../services/api'
import { createMockProduct, createMockAxiosResponse } from '../test/mocks'

describe('Admin 產品 Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ========================================
  // useProducts Hook
  // ========================================

  describe('useProducts', () => {
    it('應該自動載入產品列表', async () => {
      const mockProducts = [
        createMockProduct({ id: 'prod-1' }),
        createMockProduct({ id: 'prod-2', name: '烏龍茶' }),
      ]
      vi.mocked(productsApi.getAllAdmin).mockResolvedValue(createMockAxiosResponse(mockProducts))

      const { result } = renderHook(() => useProducts(), { wrapper: createQueryWrapper() })

      expect(result.current.isLoading).toBe(true)

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.products).toHaveLength(2)
      expect(result.current.error).toBeNull()
    })

    it('createDraft 應該建立草稿產品', async () => {
      vi.mocked(productsApi.getAllAdmin).mockResolvedValue(createMockAxiosResponse([]))
      vi.mocked(productsApi.createDraft).mockResolvedValue(
        createMockAxiosResponse(createMockProduct({ id: 'draft-1', name: '新產品草稿' }))
      )

      const { result } = renderHook(() => useProducts(), { wrapper: createQueryWrapper() })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      let draftProduct = null
      await act(async () => {
        draftProduct = await result.current.createDraft()
      })

      expect(draftProduct).toBeDefined()
      expect(productsApi.createDraft).toHaveBeenCalled()
    })

    it('updateProduct 應該更新產品', async () => {
      vi.mocked(productsApi.getAllAdmin).mockResolvedValue(
        createMockAxiosResponse([createMockProduct()])
      )
      vi.mocked(productsApi.update).mockResolvedValue(
        createMockAxiosResponse(createMockProduct({ price: 600 }))
      )

      const { result } = renderHook(() => useProducts(), { wrapper: createQueryWrapper() })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      let success = false
      await act(async () => {
        success = await result.current.updateProduct('prod-1', { price: 600 })
      })

      expect(success).toBe(true)
      expect(productsApi.update).toHaveBeenCalledWith('prod-1', { price: 600 })
    })

    it('deleteProduct 應該刪除產品', async () => {
      vi.mocked(productsApi.getAllAdmin).mockResolvedValue(
        createMockAxiosResponse([createMockProduct()])
      )
      vi.mocked(productsApi.delete).mockResolvedValue(createMockAxiosResponse({}))

      const { result } = renderHook(() => useProducts(), { wrapper: createQueryWrapper() })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      let deleteResult: { success: boolean; error?: string } = { success: false }
      await act(async () => {
        deleteResult = await result.current.deleteProduct('prod-1')
      })

      expect(deleteResult.success).toBe(true)
      expect(productsApi.delete).toHaveBeenCalledWith('prod-1')
    })

    it('deleteProduct 失敗應該返回錯誤', async () => {
      vi.mocked(productsApi.getAllAdmin).mockResolvedValue(
        createMockAxiosResponse([createMockProduct()])
      )
      const mockError = { response: { data: { message: '產品有未完成訂單，無法刪除' } } }
      vi.mocked(productsApi.delete).mockRejectedValue(mockError)

      const { result } = renderHook(() => useProducts(), { wrapper: createQueryWrapper() })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      let deleteResult: { success: boolean; error?: string } = { success: false }
      await act(async () => {
        deleteResult = await result.current.deleteProduct('prod-1')
      })

      expect(deleteResult.success).toBe(false)
      expect(deleteResult.error).toBe('產品有未完成訂單，無法刪除')
    })

    it('API 失敗應該設定錯誤', async () => {
      vi.mocked(productsApi.getAllAdmin).mockRejectedValue(new Error('載入產品失敗'))

      const { result } = renderHook(() => useProducts(), { wrapper: createQueryWrapper() })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.error).toBe('載入產品失敗')
    })
  })

})
