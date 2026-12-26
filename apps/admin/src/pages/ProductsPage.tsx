import { useState, useMemo } from 'react'
import { Edit, Trash2 } from 'lucide-react'
import { useProducts } from '../hooks/useProducts'
import { ProductEditModal } from '../components/ProductEditModal'
import { ListPage } from '../components/ListPage'
import { useDraftEditor } from '../hooks/useDraftEditor'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { getProductImageUrl, getProductPlaceholder } from '../config/placeholder.config'
import type { Product } from '@haude/types'

export function ProductsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { products, isLoading, error, refetch, createDraft, updateProduct, deleteProduct, isUpdating, isDeleting } = useProducts()
  const editor = useDraftEditor(createDraft)


  // 從已載入的產品中提取唯一分類（含草稿/下架，過濾空值後排序）
  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category).filter(Boolean))] as string[]
    return unique.sort()
  }, [products])

  // 過濾產品
  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <ListPage
      title="產品管理"
      isLoading={isLoading}
      error={error}
      onRefresh={refetch}
      create={{ label: '新增產品', ...editor.create }}
      search={{ value: searchQuery, onChange: setSearchQuery, placeholder: '搜尋產品名稱...' }}
      columns={['圖片', '產品名稱', '分類', '價格', '庫存', '狀態', '操作']}
      isEmpty={filteredProducts.length === 0}
      emptyText={searchQuery ? '找不到符合的產品' : '尚無產品資料'}
      footer={
        <>
          {/* 產品數量統計 */}
          <div className="mt-4 text-sm text-gray-500">
            共 {filteredProducts.length} 個產品
            {searchQuery && ` (搜尋結果)`}
          </div>

          {/* 編輯/新增產品 Modal */}
          {editor.editing && (
            <ProductEditModal
              product={editor.editing}
              isLoading={isUpdating}
              onClose={() => {
                editor.close()
                refetch() // Image uploads and deletes bypass the hook; the editor reads images from this list
              }}
              onUpdate={updateProduct}
              onDelete={deleteProduct}
              categories={categories}
            />
          )}

          {/* 刪除確認 Dialog */}
          {deletingProduct && (
            <ConfirmDialog
              isOpen={!!deletingProduct}
              isLoading={isDeleting}
              title="確認刪除"
              message={
                deleteError
                  ? deleteError
                  : `確定要刪除「${deletingProduct.name}」嗎？此操作無法復原。`
              }
              confirmText={deleteError ? '重試' : '確認刪除'}
              cancelText="取消"
              variant="danger"
              onConfirm={async () => {
                setDeleteError(null)
                const result = await deleteProduct(deletingProduct.id)
                if (result.success) {
                  setDeletingProduct(null)
                } else {
                  setDeleteError(result.error || '刪除失敗')
                }
              }}
              onCancel={() => {
                setDeletingProduct(null)
                setDeleteError(null)
              }}
            />
          )}
        </>
      }
    >
      {filteredProducts.map((product) => {
        // 取得圖片 URL（型別已統一為 images）
        const imageUrl = getProductImageUrl(product.images || [], product.category)

        return (
        <tr key={product.id} className="hover:bg-gray-50">
          <td className="px-4 py-3">
            <img
              src={imageUrl}
              alt={product.name}
              className="w-12 h-12 object-cover rounded-lg border border-gray-200"
              onError={(e) => {
                const img = e.target as HTMLImageElement
                const fallback = getProductPlaceholder(product.category)
                if (img.src !== fallback) img.src = fallback
              }}
            />
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <span className="font-medium text-gray-900">{product.name}</span>
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-gray-500">
            {product.category || '-'}
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-gray-900">
            NT$ {product.price?.toLocaleString()}
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            <span className={product.stock === 0 ? 'text-red-600' : 'text-gray-900'}>
              {product.stock ?? '-'}
            </span>
          </td>
          <td className="px-6 py-4 whitespace-nowrap">
            {product.isDraft ? (
              <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                草稿
              </span>
            ) : (
              <span
                className={`px-2 py-1 text-xs font-medium rounded-full ${
                  product.isActive
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {product.isActive ? '上架' : '下架'}
              </span>
            )}
          </td>
          <td className="px-6 py-4 whitespace-nowrap text-right">
            <button
              onClick={() => editor.edit(product)}
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="編輯產品"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeletingProduct(product)}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="刪除產品"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        </tr>
      )})}
    </ListPage>
  )
}
