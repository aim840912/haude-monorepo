import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Product } from '@haude/types'
import { productImagesApi } from '../services/api'
import { createQueryWrapper } from '../test/query-wrapper'
import { ProductEditModal } from './ProductEditModal'

vi.mock('../services/api', () => ({
  productImagesApi: { getImages: vi.fn(), deleteImage: vi.fn(), getUploadUrl: vi.fn(), addImage: vi.fn() },
}))
vi.mock('../lib/logger', () => ({ default: { error: vi.fn() } }))

const product: Product = {
  id: 'prod-123',
  name: '阿里山烏龍茶',
  description: '高山茶區種植的優質烏龍茶',
  category: '茶葉',
  price: 1200,
  stock: 50,
  isActive: true,
  isDraft: false,
  images: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-15T00:00:00Z',
}
const draft: Product = { ...product, name: '新產品草稿', description: '', category: '', price: 0, stock: 0, isDraft: true }

const onClose = vi.fn()
const onUpdate = vi.fn()
const onDelete = vi.fn()

function open(record: Product = product, isLoading = false) {
  render(
    <ProductEditModal
      product={record}
      isLoading={isLoading}
      onClose={onClose}
      onUpdate={onUpdate}
      onDelete={onDelete}
    />,
    { wrapper: createQueryWrapper() }
  )
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
  vi.clearAllMocks()
  onUpdate.mockResolvedValue(true)
  onDelete.mockResolvedValue({ success: true })
  vi.mocked(productImagesApi.getImages).mockResolvedValue({ data: [] } as never)
  vi.mocked(productImagesApi.deleteImage).mockResolvedValue({} as never)
})

describe('編輯產品', () => {
  it('填入現有資料', () => {
    open()

    expect(screen.getByRole('dialog', { name: '編輯產品' })).toBeInTheDocument()
    expect(screen.getByLabelText(/產品名稱/)).toHaveValue('阿里山烏龍茶')
    expect(screen.getByLabelText(/分類/)).toHaveValue('茶葉')
    expect(screen.getByLabelText(/價格/)).toHaveValue(1200)
    expect(screen.getByLabelText(/庫存/)).toHaveValue(50)
    expect(screen.getByLabelText(/產品描述/)).toHaveValue('高山茶區種植的優質烏龍茶')
    expect(screen.getByRole('radio', { name: '上架' })).toBeChecked()
  })

  it('送出修改；沒改庫存就不送，避免蓋掉開著視窗時賣出的數量', async () => {
    open()
    type(/價格/, '999')
    fireEvent.click(screen.getByRole('radio', { name: '下架' }))
    fireEvent.click(button('儲存變更'))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    const [id, data] = onUpdate.mock.calls[0]
    expect(id).toBe('prod-123')
    expect(data).toMatchObject({ price: 999, isActive: false })
    expect(data).not.toHaveProperty('stock')
    expect(data).not.toHaveProperty('isDraft')
  })

  it('改了庫存才送出庫存', async () => {
    open()
    type(/庫存/, '30')
    fireEvent.click(button('儲存變更'))

    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith('prod-123', expect.objectContaining({ stock: 30 })))
  })

  it('名稱空白時說明原因，不送出', () => {
    open()
    type(/產品名稱/, ' ')
    fireEvent.click(button('儲存變更'))

    expect(screen.getByRole('alert')).toHaveTextContent('產品名稱不能為空')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('儲存失敗時視窗留著並顯示錯誤', async () => {
    onUpdate.mockResolvedValue(false)
    open()
    fireEvent.click(button('儲存變更'))

    expect(await screen.findByRole('alert')).toHaveTextContent('儲存失敗')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('儲存中不能編輯、關閉或重複送出', () => {
    open(product, true)

    expect(button(/儲存中/)).toBeDisabled()
    expect(button('取消')).toBeDisabled()
    expect(button('關閉')).toBeDisabled()
    expect(screen.getByLabelText(/產品名稱/)).toBeDisabled()
  })
})

describe('新增產品（草稿）', () => {
  it('名稱留空讓人填，存檔後變成正式產品', async () => {
    open(draft)
    expect(screen.getByLabelText(/產品名稱/)).toHaveValue('')

    type(/產品名稱/, '新茶')
    fireEvent.click(button('新增產品'))

    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith('prod-123', expect.objectContaining({ name: '新茶', isDraft: false }))
    )
  })

  it('取消時刪掉整筆草稿', async () => {
    open(draft)
    fireEvent.click(button('取消'))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(onDelete).toHaveBeenCalledWith('prod-123')
  })
})

describe('圖片', () => {
  const image = (id: string) => ({ id, storageUrl: `https://example.com/${id}.jpg`, altText: id })
  const deletedIds = () => vi.mocked(productImagesApi.deleteImage).mock.calls.map(([, id]) => id)

  it('標記刪除不會送出表單；儲存時才真的刪', async () => {
    vi.mocked(productImagesApi.getImages).mockResolvedValue({ data: [image('old')] } as never)
    open()

    fireEvent.click(await screen.findByRole('button', { name: '刪除圖片 old' }))
    expect(onUpdate).not.toHaveBeenCalled()
    expect(deletedIds()).toEqual([])

    fireEvent.click(button('儲存變更'))
    await waitFor(() => expect(onUpdate).toHaveBeenCalled())
    expect(deletedIds()).toEqual(['old'])
  })

  it('取消時不刪原有圖片，即使已標記', async () => {
    vi.mocked(productImagesApi.getImages).mockResolvedValue({ data: [image('old')] } as never)
    open()

    fireEvent.click(await screen.findByRole('button', { name: '刪除圖片 old' }))
    fireEvent.click(button('取消'))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(deletedIds()).toEqual([])
  })

  it('剛上傳又標記刪除的圖片，取消時也會清掉', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))
    vi.mocked(productImagesApi.getUploadUrl).mockResolvedValue({
      data: { uploadUrl: 'u', filePath: 'f', publicUrl: 'p' },
    } as never)
    vi.mocked(productImagesApi.addImage).mockResolvedValue({ data: { id: 'new' } } as never)
    open()
    await screen.findByText('尚未上傳任何圖片')
    vi.mocked(productImagesApi.getImages).mockResolvedValue({ data: [image('new')] } as never)

    fireEvent.change(document.querySelector('input[type=file]')!, {
      target: { files: [new File(['x'], 'tea.png', { type: 'image/png' })] },
    })
    fireEvent.click(await screen.findByRole('button', { name: '刪除圖片 new' }))
    fireEvent.click(button('取消'))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(deletedIds()).toEqual(['new'])
    vi.unstubAllGlobals()
  })

  it('一次傳多張、中途失敗，取消時前面傳好的也會清掉', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true }).mockResolvedValue({ ok: false, statusText: 'x' }))
    vi.mocked(productImagesApi.getUploadUrl).mockResolvedValue({
      data: { uploadUrl: 'u', filePath: 'f', publicUrl: 'p' },
    } as never)
    vi.mocked(productImagesApi.addImage).mockResolvedValue({ data: { id: 'first' } } as never)
    open()
    await screen.findByText('尚未上傳任何圖片')

    const file = (name: string) => new File(['x'], name, { type: 'image/png' })
    fireEvent.change(document.querySelector('input[type=file]')!, { target: { files: [file('1.png'), file('2.png')] } })
    await screen.findByText(/上傳失敗/)
    fireEvent.click(button('取消'))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(deletedIds()).toEqual(['first'])
    vi.unstubAllGlobals()
  })

  it('圖片刪了但更新失敗，再按一次儲存不會重複刪同一張', async () => {
    vi.mocked(productImagesApi.getImages).mockResolvedValue({ data: [image('old')] } as never)
    onUpdate.mockResolvedValueOnce(false)
    open()

    fireEvent.click(await screen.findByRole('button', { name: '刪除圖片 old' }))
    fireEvent.click(button('儲存變更'))
    await screen.findByText(/儲存失敗/)
    fireEvent.click(button('儲存變更'))

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(deletedIds()).toEqual(['old'])
  })
})
