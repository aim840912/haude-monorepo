import { describe, expect, it } from 'vitest'
import type { FarmTourImage } from '@haude/types'
import { getTourImages } from './farm-tour-images'

const image = (storageUrl: string) => ({ storageUrl }) as FarmTourImage

describe('getTourImages', () => {
  it('用後台上傳的圖片，順序不變', () => {
    expect(getTourImages({ images: [image('a'), image('b')], imageUrl: 'old' })).toEqual(['a', 'b'])
  })

  it('沒上傳過就用舊的單張圖片', () => {
    expect(getTourImages({ images: [], imageUrl: 'old' })).toEqual(['old'])
    expect(getTourImages({ imageUrl: 'old' })).toEqual(['old'])
  })

  it('都沒有時回傳空的，由頁面決定預設圖', () => {
    expect(getTourImages({ images: [], imageUrl: null })).toEqual([])
  })
})
