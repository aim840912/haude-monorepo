import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

/** How long to wait for another tab's refresh cookies before retrying */
const CONCURRENT_REFRESH_WAIT_MS = 1500

function statusOf(err: unknown): number | undefined {
  return axios.isAxiosError(err) ? err.response?.status : undefined
}

function isSessionDead(refreshError: unknown): boolean {
  const status = statusOf(refreshError)
  return status === 401 || status === 403
}

interface SessionRefreshOptions {
  refreshUrl: string
  /** The session cannot be recovered: log out locally and decide where to send the user */
  onSessionDead: (request: InternalAxiosRequestConfig) => void
}

/**
 * On a 401, refresh the httpOnly session cookies once and replay the request.
 * Concurrent 401s wait in a queue so only one refresh is made.
 */
export function installSessionRefresh(
  api: AxiosInstance,
  { refreshUrl, onSessionDead }: SessionRefreshOptions
): void {
  let isRefreshing = false
  let failedQueue: Array<{
    resolve: (config: InternalAxiosRequestConfig) => void
    reject: (error: unknown) => void
    config: InternalAxiosRequestConfig
  }> = []

  function processQueue(error: unknown) {
    failedQueue.forEach(({ reject }) => reject(error))
    failedQueue = []
  }

  function retryQueue() {
    failedQueue.forEach(({ resolve, config }) => resolve(config))
    failedQueue = []
  }

  // Response interceptor - refresh token on 401
  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

      // Skip refresh for auth endpoints and already-retried requests
      const requestUrl = originalRequest?.url || ''
      const isAuthEndpoint = requestUrl.startsWith('/auth/')

      if (error.response?.status !== 401 || isAuthEndpoint || originalRequest?._retry) {
        return Promise.reject(error)
      }

      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject, config: originalRequest })
        }).then((config) => api(config as InternalAxiosRequestConfig))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        // Attempt to refresh tokens (cookies are sent automatically)
        await axios.post(refreshUrl, {}, { withCredentials: true })

        // Retry all queued requests
        retryQueue()

        // Retry the original request
        return api(originalRequest)
      } catch (refreshError) {
        // 409 = another tab rotated the refresh token a moment ago (API grace
        // window). Its Set-Cookie may still be in flight, so wait briefly, then
        // retry the original request with the cookies it set.
        // shortcut: one fixed wait; if the other tab's refresh response takes
        // longer than this the user is logged out. Upgrade path: retry the refresh
        // itself (or BroadcastChannel between tabs) instead of a timed wait.
        let sessionDead = isSessionDead(refreshError)
        if (statusOf(refreshError) === 409) {
          await new Promise((resolve) => setTimeout(resolve, CONCURRENT_REFRESH_WAIT_MS))
          try {
            const response = await api(originalRequest)
            retryQueue()
            return response
          } catch (retryError) {
            if (statusOf(retryError) !== 401) {
              // Auth got past (or the failure is unrelated): the session is alive
              retryQueue()
              return Promise.reject(retryError)
            }
            // Still 401 after the other tab had time to refresh: session is gone
            sessionDead = true
          }
        }

        processQueue(error)
        // Only a 401/403 from /auth/refresh (or still 401 after the 409 wait) means the session is dead. 429 (the
        // refresh endpoint is rate-limited per IP), 5xx, network errors and Render
        // cold-start timeouts are transient: fail this request, keep the user in.
        if (sessionDead) {
          onSessionDead(originalRequest)
        }
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }
  )
}
