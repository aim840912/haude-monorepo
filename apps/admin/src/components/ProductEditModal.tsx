import type { Product, UpdateProductData } from '@haude/types'
import { useEntityEditor } from '../hooks/useEntityEditor'
import { useFormFields } from '../hooks/useFormFields'
import { productImagesApi } from '../services/api'
import { EditModal } from './edit/EditModal'
import { EntityImages } from './edit/EntityImages'
import { ComboboxField, NumberField, RadioField, SelectField, TextAreaField, TextField } from './edit/fields'

const PRICE_UNITS = { '': '無', 斤: '斤', 盒: '盒', 罐: '罐', 包: '包', 瓶: '瓶' }

interface ProductEditModalProps {
  product: Product
  isLoading: boolean
  onClose: () => void
  onUpdate: (id: string, data: UpdateProductData) => Promise<boolean>
  onDelete: (id: string) => Promise<unknown>
  categories?: string[]
}

export function ProductEditModal({
  product,
  isLoading,
  onClose,
  onUpdate,
  onDelete,
  categories = [],
}: ProductEditModalProps) {
  const editor = useEntityEditor({
    kind: 'products',
    entity: product,
    imagesApi: productImagesApi,
    onUpdate,
    onDelete,
    onClose,
  })
  const { values, bind } = useFormFields({
    name: editor.isDraft ? '' : product.name,
    description: product.description || '',
    category: product.category || '',
    price: (product.price || '') as number | '',
    stock: (product.stock || '') as number | '',
    isActive: product.isActive ?? true,
    priceUnit: product.priceUnit || '',
    isReviewsVisible: product.isReviewsVisible ?? true,
  })

  const handleSubmit = () => {
    const price = Number(values.price)
    const stock = Number(values.stock)
    if (!values.name.trim()) return editor.setError('產品名稱不能為空')
    if (price < 0) return editor.setError('價格不能為負數')
    if (stock < 0) return editor.setError('庫存不能為負數')

    void editor.save({
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category.trim(),
      price,
      // Only when edited: orders may have changed the stock since this form was opened
      ...(stock !== product.stock && { stock }),
      isActive: values.isActive,
      priceUnit: values.priceUnit,
      isReviewsVisible: values.isReviewsVisible,
    })
  }

  return (
    <EditModal
      title={editor.isDraft ? '新增產品' : '編輯產品'}
      submitLabel={editor.isDraft ? '新增產品' : '儲存變更'}
      error={editor.error}
      isSaving={isLoading}
      isCancelling={editor.isCancelling}
      onCancel={editor.cancel}
      onSubmit={handleSubmit}
    >
      <TextField label="產品名稱" required {...bind('name')} />
      <ComboboxField label="分類" options={categories} placeholder="選擇或輸入分類" {...bind('category')} />
      <div className="grid grid-cols-3 gap-4">
        <NumberField label="價格 (NT$)" required min={0} {...bind('price')} />
        <SelectField label="單位" options={PRICE_UNITS} {...bind('priceUnit')} />
        <NumberField label="庫存" min={0} {...bind('stock')} />
      </div>
      <TextAreaField label="產品描述" {...bind('description')} />
      <RadioField label="上架狀態" on="上架" off="下架" {...bind('isActive')} />
      <RadioField label="顧客評價" on="公開顯示" off="僅 Admin 可見" {...bind('isReviewsVisible')} />
      <EntityImages label="產品圖片" disabled={isLoading || editor.isCancelling} {...editor.images} />
    </EditModal>
  )
}
