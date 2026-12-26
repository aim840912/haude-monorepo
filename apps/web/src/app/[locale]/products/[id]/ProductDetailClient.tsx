'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Share2, ShoppingCart, Truck, Shield, RefreshCw, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useCartStore } from '@/stores/cartStore'
import { isAuthenticated, useAuthStore } from '@/stores/authStore'
import { useToast } from '@haude/client/toast'
import { ImageCarousel } from '@/components/ui/ImageCarousel'
import { PLACEHOLDER_IMAGES } from '@/config/placeholder.config'
import { cn } from '@/lib/utils'
import logger from '@/lib/logger'
import { ReviewSection } from '@/components/features/reviews'

import { FREE_SHIPPING_THRESHOLD, type Product } from '@haude/types'

// 使用 Product 型別（保持一致性）
export type ProductData = Product

interface ProductDetailClientProps {
  product: Product
}

/**
 * 產品詳情頁 - 客戶端元件
 *
 * 處理互動功能：加入購物車、數量選擇、分享等
 */
export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const router = useRouter()
  const { success, error: showError, info } = useToast()
  const { addItem, isLoading: isAddingToCart } = useCartStore()
  const { user } = useAuthStore()
  const [quantity, setQuantity] = useState(1)
  const [addedToCart, setAddedToCart] = useState(false)

  // 顧客評價區：預設公開；若商品被設為「僅 admin 可見」，一般訪客/會員看不到
  const canViewReviews = product.isReviewsVisible !== false || user?.role === 'ADMIN'

  // 建構圖片 URL 陣列（供 ImageCarousel 使用）
  const imageUrls =
    product.images && product.images.length > 0
      ? product.images.map((img) => img.storageUrl).filter(Boolean)
      : [PLACEHOLDER_IMAGES.product(product.category)]

  // 取得庫存
  const stock = product.stock

  // 計算折扣
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0

  const handleShare = async () => {
    const shareUrl = window.location.href
    const shareData = {
      title: product.name,
      text: `查看這個產品：${product.name}`,
      url: shareUrl,
    }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        await navigator.clipboard.writeText(shareUrl)
        success('連結已複製', '可以貼上分享給朋友')
      }
    } catch {
      // User cancelled or error
    }
  }

  const handleAddToCart = async () => {
    try {
      await addItem(product, quantity)
      setAddedToCart(true)
      setTimeout(() => setAddedToCart(false), 2000)

      // Prompt unauthenticated users to log in (once per session)
      if (!isAuthenticated()) {
        const hintKey = 'cart-login-hint-shown'
        if (!sessionStorage.getItem(hintKey)) {
          sessionStorage.setItem(hintKey, 'true')
          info('登入後可跨裝置同步購物車', '目前購物車僅儲存在此裝置')
        }
      }
    } catch (err) {
      logger.error('加入購物車失敗', { error: err })
      showError('加入購物車失敗', '請稍後再試')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background">
      {/* 頂部導航 */}
      <div className="bg-white border-b sticky top-[var(--header-height)] z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/products')}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>返回產品列表</span>
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-1 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="分享"
            >
              <Share2 className="w-5 h-5" />
              <span className="text-sm">分享</span>
            </button>
          </div>
        </div>
      </div>

      {/* 主要內容 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* 左側：圖片區 */}
          <div className="space-y-4">
            <ImageCarousel
              images={imageUrls}
              productName={product.name}
              autoPlayInterval={4000}
              showIndicators={true}
              showArrows={true}
            />
          </div>

          {/* 右側：產品資訊 */}
          <div className="space-y-6">
            {/* 類別 */}
            <Link
              href={`/products?category=${product.category}`}
              className="inline-block text-sm text-green-700 hover:text-green-800 dark:text-green-600 dark:hover:text-green-700 uppercase tracking-wider"
            >
              {product.category}
            </Link>

            {/* 名稱 */}
            <h1 className="text-3xl font-bold text-gray-900 dark:text-foreground">{product.name}</h1>

            {/* 價格區 */}
            <div className="flex items-baseline gap-4">
              <span className="text-3xl font-bold text-green-900 dark:text-green-400">
                NT$ {product.price.toLocaleString()}
                {product.priceUnit && (
                  <span className="text-lg font-normal text-gray-600 ml-1 dark:text-text-secondary">
                    / {product.priceUnit}
                  </span>
                )}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-xl text-gray-500 line-through dark:text-text-tertiary">
                    NT$ {product.originalPrice.toLocaleString()}
                  </span>
                  <span className="text-sm font-bold text-red-700 bg-red-100 px-2 py-1 rounded">
                    -{discountPercent}%
                  </span>
                </>
              )}
            </div>

            {/* 庫存 */}
            <div className="text-sm">
              {stock > 0 ? (
                <span className="text-green-700 dark:text-green-600">庫存充足 ({stock})</span>
              ) : (
                <span className="text-red-500">缺貨中</span>
              )}
            </div>

            {/* 描述 */}
            <div className="prose prose-gray max-w-none">
              <p className="text-gray-600 leading-relaxed dark:text-text-secondary">{product.description}</p>
            </div>

            {/* 數量選擇 */}
            <div className="flex items-center gap-4">
              <span className="text-gray-700 font-medium dark:text-foreground">數量</span>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 dark:text-text-secondary dark:hover:bg-white/10 transition-colors"
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <span className="px-4 py-2 border-x border-gray-300 min-w-[60px] text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(Math.min(stock, quantity + 1))}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 dark:text-text-secondary dark:hover:bg-white/10 transition-colors"
                  disabled={quantity >= stock}
                >
                  +
                </button>
              </div>
            </div>

            {/* 購買按鈕 */}
            <div className="flex gap-4">
              <button
                onClick={handleAddToCart}
                disabled={stock <= 0 || isAddingToCart}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-4 rounded-lg font-medium transition-colors',
                  addedToCart
                    ? 'bg-green-700 text-white'
                    : stock > 0 && !isAddingToCart
                      ? 'bg-[#1b5e20] text-white hover:bg-[#2e7d32]'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                )}
              >
                {isAddingToCart ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    處理中...
                  </>
                ) : addedToCart ? (
                  <>
                    <ShoppingCart className="w-5 h-5" />
                    已加入購物車
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-5 h-5" />
                    加入購物車
                  </>
                )}
              </button>
            </div>

            {/* 服務保證 */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t">
              <div className="flex flex-col items-center text-center">
                <Truck className="w-6 h-6 text-green-600 mb-2" />
                <span className="text-sm text-gray-600 dark:text-text-secondary">
                  滿 NT$ {FREE_SHIPPING_THRESHOLD.toLocaleString()} 免運
                </span>
              </div>
              <div className="flex flex-col items-center text-center">
                <Shield className="w-6 h-6 text-green-600 mb-2" />
                <span className="text-sm text-gray-600 dark:text-text-secondary">品質保證</span>
              </div>
              <div className="flex flex-col items-center text-center">
                <RefreshCw className="w-6 h-6 text-green-600 mb-2" />
                <span className="text-sm text-gray-600 dark:text-text-secondary">7天退換</span>
              </div>
            </div>
          </div>
        </div>

        {/* 評論區（若商品設為僅 admin 可見，一般訪客/會員不顯示） */}
        {canViewReviews && (
          <div className="mt-12 pt-8 border-t">
            <ReviewSection productId={product.id} productName={product.name} />
          </div>
        )}
      </div>
    </div>
  )
}
