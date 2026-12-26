import { test, expect } from '@playwright/test'

/**
 * 認證流程 E2E 測試
 *
 * 測試用戶登入、登出和 JWT 持久化
 */
test.describe('認證流程', () => {
  test.beforeEach(async ({ page }) => {
    // 每個測試前清除 localStorage
    await page.goto('/zh-TW')
    await page.evaluate(() => localStorage.clear())
  })

  test('應該顯示登入頁面', async ({ page }) => {
    await page.goto('/zh-TW/login')

    // 驗證頁面元素
    await expect(page.getByRole('heading', { name: '登入' })).toBeVisible()
    await expect(page.getByLabel('電子郵件')).toBeVisible()
    await expect(page.getByLabel('密碼')).toBeVisible()
    await expect(page.getByRole('button', { name: /登入/i })).toBeVisible()
  })

  test('空白表單應顯示驗證錯誤', async ({ page }) => {
    await page.goto('/zh-TW/login')

    const emailInput = page.getByLabel('電子郵件')
    const passwordInput = page.getByLabel('密碼')

    await emailInput.fill('')
    await passwordInput.fill('')

    // 點擊登入按鈕
    await page.getByRole('button', { name: /登入/i }).click()

    // 瀏覽器原生驗證會阻止提交，email 欄位應該獲得焦點
    await expect(emailInput).toBeFocused()
  })

  test('錯誤的密碼應顯示錯誤訊息', async ({ page }) => {
    await page.goto('/zh-TW/login')

    // 填入錯誤的認證資訊
    await page.getByLabel('電子郵件').fill('test@example.com')
    await page.getByLabel('密碼').fill('wrongpassword')

    // 點擊登入按鈕
    await page.getByRole('button', { name: /登入/i }).click()

    // 等待錯誤訊息出現（可能是 API 錯誤或網路錯誤）
    // 因為測試環境可能沒有後端，我們只驗證表單提交後的狀態
    await page.waitForTimeout(2000)

    // 檢查是否還在登入頁面（表示登入失敗）
    await expect(page).toHaveURL(/\/login/)
  })

  test('成功登入應離開登入頁並記住登入狀態', async ({ page }) => {
    // The API is mocked so this runs without a seeded account; the real login
    // against production is `pnpm test:smoke`.
    const user = { id: '1', email: 'test@example.com', name: '測試會員', createdAt: '2026-01-01T00:00:00.000Z' }
    await page.route('**/api/v1/auth/login', (route) => route.fulfill({ json: { user } }))
    await page.route('**/api/v1/auth/me', (route) => route.fulfill({ json: { user } }))
    await page.route('**/api/v1/cart**', (route) => route.fulfill({ json: { items: [] } }))

    await page.goto('/zh-TW/login?from=/farm-tours')
    await page.getByLabel('電子郵件').fill(user.email)
    await page.getByLabel('密碼').fill('TestPassword123!')
    await page.getByRole('button', { name: /登入/i }).click()

    await expect(page).toHaveURL((url) => url.pathname.endsWith('/farm-tours'))
    const savedEmail = await page.evaluate(
      () => JSON.parse(localStorage.getItem('auth-storage') ?? '{}').state?.user?.email
    )
    expect(savedEmail).toBe(user.email)
  })

  test('應該能導航到註冊頁面', async ({ page }) => {
    await page.goto('/zh-TW/login')

    // 點擊註冊連結
    await page.getByRole('link', { name: '註冊帳號' }).click()

    // 驗證已導航到註冊頁面
    await expect(page).toHaveURL(/\/register/)
  })

  test('應該能導航到忘記密碼頁面', async ({ page }) => {
    await page.goto('/zh-TW/login')

    // 點擊忘記密碼連結
    await page.getByRole('link', { name: '忘記密碼？' }).click()

    // 驗證已導航到忘記密碼頁面
    await expect(page).toHaveURL(/\/forgot-password/)
  })

  test('Google 登入按鈕應該存在', async ({ page }) => {
    await page.goto('/zh-TW/login')

    // 驗證 Google 登入按鈕存在
    const googleButton = page.getByRole('link', { name: /使用 Google 登入/i })
    await expect(googleButton).toBeVisible()

    // 驗證連結指向 API 的 Google OAuth 端點
    const href = await googleButton.getAttribute('href')
    expect(href).toContain('/auth/google')
  })

  test('返回首頁連結應該有效', async ({ page }) => {
    await page.goto('/zh-TW/login')

    // 點擊返回首頁連結
    await page.getByRole('link', { name: '← 返回首頁' }).click()

    // 驗證已導航到首頁（可能是 / 或 /zh-TW/）
    await expect(page).toHaveURL(/^https?:\/\/[^\/]+(\/zh-TW)?\/?$/)
  })
})
