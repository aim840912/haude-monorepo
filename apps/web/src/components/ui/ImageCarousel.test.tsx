import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ImageCarousel } from './ImageCarousel'

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, onError }: { src: string; alt: string; onError?: () => void }) => (
    <img src={src} alt={alt} onError={onError} />
  ),
}))

const show = (images: string[]) => <ImageCarousel images={images} productName="採茶" autoPlayInterval={0} />
const mainImage = () => screen.getByAltText(/^採茶( - \d+)?$/)

describe('ImageCarousel', () => {
  it('一張圖載入失敗，不影響下一張', () => {
    render(show(['/broken.jpg', '/ok.jpg']))
    fireEvent.error(mainImage())
    expect(mainImage()).not.toHaveAttribute('src', '/broken.jpg')

    fireEvent.click(screen.getByRole('button', { name: '下一張圖片' }))

    expect(mainImage()).toHaveAttribute('src', '/ok.jpg')
  })

  it('照片變少、目前那張已不存在時，改顯示最後一張', () => {
    const { rerender } = render(show(['/1.jpg', '/2.jpg', '/3.jpg']))
    fireEvent.click(screen.getByRole('button', { name: '檢視第 3 張圖片' }))
    expect(mainImage()).toHaveAttribute('src', '/3.jpg')

    rerender(show(['/1.jpg']))

    expect(mainImage()).toHaveAttribute('src', '/1.jpg')
  })
})
