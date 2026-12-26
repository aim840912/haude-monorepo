import { Suspense } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { lazyPage } from './lib/lazy-page'
import { queryClient } from './lib/query-client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
// 高頻首屏頁面 - 靜態 import
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { AuthCallbackPage } from './pages/AuthCallbackPage'
import { ProductsPage } from './pages/ProductsPage'
import { OrdersPage } from './pages/OrdersPage'
import { UsersPage } from './pages/UsersPage'
import { SettingsPage } from './pages/SettingsPage'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ErrorBoundary } from './components/errors'
import { ToastProvider } from '@haude/client/toast'
import { SystemStatusProvider } from './components/system/SystemStatusProvider'
import { PageLoader } from './components/PageLoader'
import { Agentation } from 'agentation'
// 低頻頁面 - lazy import（減少 initial bundle，將 recharts 等大型依賴延遲載入）
const FarmToursPage = lazyPage(() => import('./pages/FarmToursPage'), 'FarmToursPage')
const SchedulesPage = lazyPage(() => import('./pages/SchedulesPage'), 'SchedulesPage')
const LocationsPage = lazyPage(() => import('./pages/LocationsPage'), 'LocationsPage')
const PaymentsPage = lazyPage(() => import('./pages/PaymentsPage'), 'PaymentsPage')
const DiscountsPage = lazyPage(() => import('./pages/DiscountsPage'), 'DiscountsPage')
const SocialPostsPage = lazyPage(() => import('./pages/SocialPostsPage'), 'SocialPostsPage')
const UserDetailPage = lazyPage(() => import('./pages/UserDetailPage'), 'UserDetailPage')
const SiteImagesPage = lazyPage(() => import('./pages/SiteImagesPage'), 'SiteImagesPage')
const SystemPage = lazyPage(() => import('./pages/SystemPage'), 'SystemPage')
const ReportsPage = lazyPage(() => import('./pages/ReportsPage'), 'ReportsPage')
const AuditLogsPage = lazyPage(() => import('./pages/AuditLogsPage'), 'AuditLogsPage')
const StockAlertsPage = lazyPage(() => import('./pages/StockAlertsPage'), 'StockAlertsPage')

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <SystemStatusProvider>
            <Routes>
              {/* 公開路由 */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />

              {/* 受保護的路由 */}
              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                {/* 低頻頁面 - lazy loaded */}
                <Route path="/farm-tours" element={<Suspense fallback={<PageLoader />}><FarmToursPage /></Suspense>} />
                <Route path="/schedules" element={<Suspense fallback={<PageLoader />}><SchedulesPage /></Suspense>} />
                <Route path="/locations" element={<Suspense fallback={<PageLoader />}><LocationsPage /></Suspense>} />
                <Route path="/payments" element={<Suspense fallback={<PageLoader />}><PaymentsPage /></Suspense>} />
                <Route path="/discounts" element={<Suspense fallback={<PageLoader />}><DiscountsPage /></Suspense>} />
                <Route path="/social-posts" element={<Suspense fallback={<PageLoader />}><SocialPostsPage /></Suspense>} />
                <Route path="/users/:id" element={<Suspense fallback={<PageLoader />}><UserDetailPage /></Suspense>} />
                <Route path="/reports" element={<Suspense fallback={<PageLoader />}><ReportsPage /></Suspense>} />
                <Route path="/site-images" element={<Suspense fallback={<PageLoader />}><SiteImagesPage /></Suspense>} />
                <Route path="/system" element={<Suspense fallback={<PageLoader />}><SystemPage /></Suspense>} />
                <Route path="/audit-logs" element={<Suspense fallback={<PageLoader />}><AuditLogsPage /></Suspense>} />
                <Route path="/stock-alerts" element={<Suspense fallback={<PageLoader />}><StockAlertsPage /></Suspense>} />
              </Route>

              {/* 其他路由重導向 */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SystemStatusProvider>
        </BrowserRouter>
      </ToastProvider>
      </QueryClientProvider>
      {import.meta.env.DEV && <Agentation endpoint="http://localhost:4747" />}
    </ErrorBoundary>
  )
}

export default App
