import axios from 'axios'
import { installSessionRefresh } from '@haude/client/session-refresh'
import { useAuthStore } from '../../stores/authStore'
import { API_URL } from './api-url'

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send httpOnly cookies automatically
})

// JWT is in httpOnly cookies (sent automatically). CSRF is enforced by the API's
// Origin check, so no token header is needed.

let isRedirectingToLogin = false

installSessionRefresh(api, {
  refreshUrl: `${API_URL}/auth/refresh`,
  onSessionDead: () => {
    if (isRedirectingToLogin) return
    isRedirectingToLogin = true
    useAuthStore.getState().logout()
    window.location.href = '/login'
  },
})
