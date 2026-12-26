import { test, expect, Page } from '@playwright/test'

/**
 * A returning customer: the browser still says "logged in" but the server
 * session is gone, so the first authenticated request and the refresh both answer 401.
 */
async function returnWithExpiredSession(page: Page) {
  await page.goto('/zh-TW')
  await page.evaluate(() => {
    localStorage.setItem(
      'auth-storage',
      JSON.stringify({
        state: {
          user: { id: '1', email: 'test@example.com', name: 'Test User' },
          isAuthenticated: true,
        },
        version: 1,
      })
    )
  })
  const unauthorized = { status: 401, json: { statusCode: 401, message: 'Unauthorized' } }
  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill(unauthorized))
  // Other calls go to the real API, which answers 401 because there is no cookie
  await page.route('**/reviews/check-eligibility', (route) => route.fulfill(unauthorized))
}

const isLoggedIn = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('auth-storage') ?? '{}').state?.isAuthenticated)

test.describe('登入過期', () => {
  test('公開的商品頁登出後留在原頁', async ({ page }) => {
    const products = await (await page.request.get('/api/v1/products')).json()
    const path = `/products/${products[0].id}`
    await returnWithExpiredSession(page)

    await page.goto(path)

    await expect.poll(() => isLoggedIn(page)).toBe(false)
    // The old redirect fired right after the logout; give it time to show up
    await page.waitForTimeout(1500)
    expect(new URL(page.url()).pathname).toBe(path)
    await expect(page.getByRole('heading', { level: 1, name: products[0].name })).toBeVisible()
  })

  test('購物車開著時登入過期，改數量會導去登入，不是只顯示空購物車', async ({ page }) => {
    await returnWithExpiredSession(page)
    // Still signed in when the page opened
    await page.route('**/members/me/level', (route) =>
      route.fulfill({
        json: { level: 'NORMAL', displayName: '普通會員', discountPercent: 0, freeShipping: false, pointMultiplier: 1 },
        headers: {
          'access-control-allow-origin': new URL(page.url()).origin,
          'access-control-allow-credentials': 'true',
        },
      })
    )
    await page.route('**/api/v1/cart**', (route) =>
      route.fulfill({ status: 401, json: { statusCode: 401, message: 'Unauthorized' } })
    )
    await page.evaluate(() => {
      const item = { id: '1', productId: 'prod-1', name: '測試茶葉', price: 500, quantity: 2, maxQuantity: 10 }
      localStorage.setItem(
        'cart-storage',
        JSON.stringify({ state: { items: [item], lastUpdatedAt: Date.now() }, version: 0 })
      )
    })
    await page.goto('/cart')

    await page.locator('main button:has(svg.lucide-plus)').first().click()

    await expect(page).toHaveURL(
      (url) => url.pathname === '/login' && url.searchParams.get('from') === '/cart'
    )
  })

  // /payment-result is not behind ProtectedRoute and needs its query string back
  for (const path of ['/cart', '/orders', '/account/membership', '/payment-result?orderId=abc']) {
    test(`需要登入的 ${path} 導去登入並記住原頁`, async ({ page }) => {
      await returnWithExpiredSession(page)

      await page.goto(path)

      await expect(page).toHaveURL(
        (url) => url.pathname === '/login' && url.searchParams.get('from') === path
      )
    })
  }
})
