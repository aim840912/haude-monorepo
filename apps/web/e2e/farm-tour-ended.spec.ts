import { test, expect } from '@playwright/test'

test('日期已過的行程在列表顯示已結束，不能報名', async ({ page }) => {
  const tour = {
    id: 'ended-1',
    name: '過期行程',
    description: '測試',
    date: '2020-01-01T00:00:00.000Z',
    startTime: '09:00',
    endTime: '12:00',
    price: 500,
    maxParticipants: 20,
    currentParticipants: 5,
    location: '梅山茶園',
    status: 'upcoming',
    type: 'harvest',
    tags: [],
  }
  await page.route('**/api/v1/farm-tours', (route) => route.fulfill({ json: [tour] }))

  await page.goto('/farm-tours')

  const card = page.locator('div.group', { has: page.getByRole('link', { name: '過期行程' }) })
  await expect(card).toContainText('已結束')
  await expect(card).not.toContainText('立即報名')
})
