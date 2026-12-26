import { Suspense } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { ErrorBoundary } from '../components/errors'
import { lazyPage } from './lazy-page'

vi.mock('./logger', () => ({ default: { error: vi.fn() } }))

const reload = vi.fn()
const missingFile = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))

function open(load: () => Promise<{ ReportsPage: () => React.ReactNode }>) {
  const Page = lazyPage(load, 'ReportsPage')
  // Outside a router, like the boundary in App.tsx
  render(
    <ErrorBoundary>
      <Suspense fallback="載入中">
        <Page />
      </Suspense>
    </ErrorBoundary>
  )
}

describe('lazyPage', () => {
  beforeEach(() => {
    sessionStorage.clear()
    reload.mockClear()
    vi.stubGlobal('location', { ...window.location, reload })
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('正常時顯示頁面', async () => {
    open(async () => ({ ReportsPage: () => <p>報表</p> }))

    expect(await screen.findByText('報表')).toBeInTheDocument()
    expect(reload).not.toHaveBeenCalled()
  })

  it('檔案已被新版取代時重新載入一次，畫面停在載入中', async () => {
    open(missingFile)

    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
    expect(screen.getByText('載入中')).toBeInTheDocument()
  })

  it('重新載入後還是失敗，顯示錯誤畫面，不再重複載入', async () => {
    sessionStorage.setItem('reloaded-for-update', String(Date.now()))
    open(missingFile)

    expect(await screen.findByText('發生錯誤')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '返回首頁' })).toHaveAttribute('href', '/')
    expect(reload).not.toHaveBeenCalled()
  })
})
