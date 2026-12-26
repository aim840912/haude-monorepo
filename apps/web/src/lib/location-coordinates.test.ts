import { describe, expect, it } from 'vitest'
import { getCoordinates } from './location-coordinates'

describe('getCoordinates', () => {
  it('把 API 給的字串座標轉成數字', () => {
    expect(getCoordinates({ lat: '23.5878', lng: '120.5569' })).toEqual({ lat: 23.5878, lng: 120.5569 })
  })

  it('沒有座標時回傳 null', () => {
    expect(getCoordinates({ lat: null, lng: null })).toBeNull()
  })
})
