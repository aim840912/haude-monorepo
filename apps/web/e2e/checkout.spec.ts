import { test, expect, Page } from '@playwright/test'

/**
 * 結帳流程 E2E 測試
 *
 * The checkout page renders from localStorage and calls the API only on submit,
 * so a fake session is enough here and nothing is written to the database.
 * The real order -> stock round trip is covered by
 * .claude/skills/verify-haude/order-flow.mjs.
 */

const FAKE_AUTH = {
  state: {
    user: { id: '1', email: 'test@example.com', name: 'Test User', createdAt: '2025-01-01T00:00:00Z' },
    isAuthenticated: true,
  },
  version: 1,
}

const CART_ITEM = {
  id: '1',
  productId: 'prod-1',
  name: '測試茶葉',
  price: 500,
  quantity: 2,
  maxQuantity: 10,
}

const NORMAL = { level: 'NORMAL', displayName: '普通會員', discountPercent: 0, freeShipping: false, pointMultiplier: 1 }
const GOLD = { level: 'GOLD', displayName: '金卡會員', discountPercent: 15, freeShipping: true, pointMultiplier: 2 }

async function openCheckout(page: Page, items: (typeof CART_ITEM)[], member = NORMAL) {
  await page.route('**/members/me/level', (route) =>
    route.fulfill({
      json: member,
      headers: {
        'access-control-allow-origin': new URL(page.url()).origin,
        'access-control-allow-credentials': 'true',
      },
    })
  )
  await page.evaluate(
    ({ auth, cart }) => {
      localStorage.setItem('auth-storage', JSON.stringify(auth))
      localStorage.setItem('cart-storage', JSON.stringify(cart))
    },
    { auth: FAKE_AUTH, cart: { state: { items, lastUpdatedAt: Date.now() }, version: 0 } }
  )
  await page.goto('/zh-TW/checkout')
}

test.describe('結帳流程', () => {
  test.beforeEach(async ({ page }) => {
    // 每個測試前清除 localStorage
    await page.goto('/zh-TW')
    await page.evaluate(() => localStorage.clear())
  })

  test('未登入時重導向到登入頁，並保留原始目標 URL', async ({ page }) => {
    await page.goto('/zh-TW/checkout')

    await expect(page).toHaveURL(/\/login\?from=[^&]*checkout/)
  })

  test('購物車為空時顯示提示與瀏覽產品連結', async ({ page }) => {
    await openCheckout(page, [])

    await expect(page.getByRole('heading', { name: '購物車是空的' })).toBeVisible()
    await expect(page.getByRole('link', { name: '瀏覽產品' })).toBeVisible()
  })

  test('返回購物車按鈕導向購物車頁', async ({ page }) => {
    await openCheckout(page, [CART_ITEM])

    await page.getByRole('button', { name: '返回購物車' }).click()

    await expect(page).toHaveURL(/\/cart$/)
  })

  test('訂單摘要顯示商品、件數與總計', async ({ page }) => {
    await openCheckout(page, [CART_ITEM])

    await expect(page.getByRole('heading', { name: '訂單摘要' })).toBeVisible()
    await expect(page.getByText('測試茶葉')).toBeVisible()
    await expect(page.getByText('小計（2 件）')).toBeVisible()
    await expect(page.getByText('總計', { exact: true }).locator('..')).toContainText('NT$ 1,000')
  })

  test('未滿免運門檻時，總計包含 API 會收的運費', async ({ page }) => {
    await openCheckout(page, [{ ...CART_ITEM, quantity: 1 }])

    await expect(page.getByText('總計', { exact: true }).locator('..')).toContainText('NT$ 560')
  })

  test('金卡會員未滿門檻也免運，並套用會員折扣', async ({ page }) => {
    await openCheckout(page, [{ ...CART_ITEM, quantity: 1 }], GOLD)

    await expect(page.getByText('總計', { exact: true }).locator('..')).toContainText('NT$ 425')
  })

  test('會員等級還沒讀到時，不顯示金額也不能送出', async ({ page }) => {
    await openCheckout(page, [CART_ITEM])
    await page.route('**/members/me/level', () => {}) // never answers
    await page.reload()

    await expect(page.getByText('總計', { exact: true }).locator('..')).toContainText('計算中')
    await expect(page.getByRole('button', { name: '確認訂單' })).toBeDisabled()
  })

  test('會員等級讀取失敗時明白告知，仍可下單', async ({ page }) => {
    await openCheckout(page, [CART_ITEM])
    await page.route('**/members/me/level', (route) => route.abort())
    await page.reload()

    await expect(page.getByText(/會員優惠暫時無法載入/)).toBeVisible()
    await expect(page.getByRole('button', { name: '確認訂單' })).toBeEnabled()
  })

  test('付款方式只開放電話確認訂單', async ({ page }) => {
    await openCheckout(page, [CART_ITEM])

    await expect(page.getByRole('radio', { name: /電話確認訂單/ })).toBeChecked()
    for (const name of [/信用卡/, /ATM 轉帳/, /超商代碼/]) {
      await expect(page.getByRole('radio', { name })).toBeDisabled()
    }
  })

  test('必填欄位空白時顯示錯誤且不送出訂單', async ({ page }) => {
    let orderRequests = 0
    await page.route('**/api/v1/orders', async (route) => {
      orderRequests++
      await route.abort()
    })
    await openCheckout(page, [CART_ITEM])

    await page.getByRole('button', { name: '確認訂單', exact: true }).click()

    for (const message of [
      '請輸入收件人姓名',
      '請輸入聯絡電話',
      '請輸入郵遞區號',
      '請輸入詳細地址',
    ]) {
      await expect(page.getByText(message, { exact: true })).toBeVisible()
    }
    // '請選擇縣市' is also the placeholder option of the select
    await expect(page.getByRole('paragraph').filter({ hasText: '請選擇縣市' })).toBeVisible()
    expect(orderRequests).toBe(0)
  })

  test('填完表單後送出正確的訂單內容並導向訂單頁', async ({ page }) => {
    let order: unknown
    await page.route('**/api/v1/orders', async (route) => {
      order = route.request().postDataJSON()
      await route.fulfill({ status: 201, json: { id: 'order-1' } })
    })
    await page.route('**/api/v1/cart', (route) => route.fulfill({ json: { items: [] } }))
    // Without this the real API answers 401 and the page logs out mid-assertion
    await page.route('**/api/v1/orders/order-1', (route) =>
      route.fulfill({ status: 404, json: { message: 'stub' } })
    )
    await openCheckout(page, [CART_ITEM])

    await page.getByPlaceholder('請輸入真實姓名').fill('王小明')
    await page.getByPlaceholder('0912-345-678').fill('0912-345-678')
    await page.getByRole('combobox').selectOption('嘉義縣')
    await page.getByPlaceholder('例：100').fill('603')
    await page.getByPlaceholder('路名、巷弄、樓層、門牌號碼').fill('測試路 1 號')
    await page.getByRole('button', { name: '確認訂單', exact: true }).click()

    await expect(page).toHaveURL(/\/orders\/order-1$/)
    expect(order).toMatchObject({
      items: [{ productId: 'prod-1', quantity: 2 }],
      shippingAddress: {
        name: '王小明',
        phone: '0912-345-678',
        city: '嘉義縣',
        postalCode: '603',
        street: '測試路 1 號',
      },
      paymentMethod: 'STORE_CONTACT',
    })
  })
})
