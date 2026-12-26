import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { EventSchema } from './EventSchema'

describe('EventSchema', () => {
  it('API 的 UTC 午夜日期加上開始時間，組成有效的台灣時間', () => {
    const { container } = render(
      <EventSchema
        event={{
          id: 'tour-1',
          name: '採茶體驗',
          description: '測試',
          date: '2026-07-26T00:00:00.000Z',
          startTime: '09:00',
          endTime: '12:00',
          price: 500,
          maxParticipants: 20,
          location: '梅山茶園',
        }}
      />
    )

    const schema = JSON.parse(container.querySelector('script')!.innerHTML)
    expect(schema).toMatchObject({
      startDate: '2026-07-26T09:00:00+08:00',
      endDate: '2026-07-26T12:00:00+08:00',
      offers: { validFrom: '2026-07-26T00:00:00+08:00' },
    })
  })
})
