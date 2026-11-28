import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { store } from '../store'
import { logout } from '../store/slices/authSlice'
import { getDeviceFingerprint } from '../utils/fingerprint'
import { isRefreshRejected, refreshAccessToken } from './tokenRefresh'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_GATEWAY_URL || ''

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Crucial for sending/receiving HttpOnly cookies (refresh token)
})

const setAuthHeader = (config: any, token: string) => {
  if (!config.headers) {
    config.headers = {}
  }
  if (typeof config.headers.set === 'function') {
    config.headers.set('Authorization', `Bearer ${token}`)
  } else {
    config.headers['Authorization'] = `Bearer ${token}`
  }
}

// Request Interceptor: Attach Access Token and Device Fingerprint
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = store.getState().auth.token
    if (token) {
      setAuthHeader(config, token)
    }

    if (config.headers) {
      // Cookie refresh token riêng của trang quản trị (adminRefreshToken), không đụng phiên của trang người dùng
      config.headers['X-Client-App'] = 'ADMIN'
      const fingerprint = await getDeviceFingerprint()
      if (fingerprint && !config.headers['X-Device-Fingerprint']) {
        config.headers['X-Device-Fingerprint'] = fingerprint
        config.headers['X-Client-Type'] = 'WEB'
      }
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response Interceptor: 401 vì access token hết hạn -> làm mới qua điểm duy nhất (tokenRefresh) rồi gửi lại yêu cầu một lần
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    const url = originalRequest?.url || ''
    const isAuthCall = url.includes('/api/v1/auth/login') || url.includes('/api/v1/auth/refresh') || url.includes('/api/v1/auth/logout')

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry || isAuthCall) {
      return Promise.reject(error)
    }
    originalRequest._retry = true

    try {
      const newAccessToken = await refreshAccessToken()
      setAuthHeader(originalRequest, newAccessToken)
      return api(originalRequest)
    } catch (refreshError: any) {
      // Chỉ đăng xuất khi máy chủ từ chối hẳn refresh token; lỗi mạng tạm thời thì giữ phiên
      if (isRefreshRejected(refreshError) && store.getState().auth.token) {
        store.dispatch(logout())
      }
      return Promise.reject(refreshError)
    }
  }
)

export default api
