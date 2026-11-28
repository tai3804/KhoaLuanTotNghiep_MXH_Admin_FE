import axios from 'axios'
import { store } from '../store'
import { setCredentials, extractUserFromToken } from '../store/slices/authSlice'
import { getDeviceFingerprint } from '../utils/fingerprint'

/**
 * Điểm DUY NHẤT gọi POST /api/v1/auth/refresh trong trang admin.
 *
 * auth-service xoay vòng refresh token: mỗi refresh token chỉ dùng được một lần, gửi lại token cũ bị coi là dùng lại token bị
 * đánh cắp và thiết bị bị thu hồi (bị đăng xuất). Vì vậy không để hai yêu cầu refresh chạy song song:
 *  - trong một tab: mọi nơi cần làm mới (mở trang, interceptor 401) dùng chung một promise đang chạy;
 *  - giữa các tab: khoá Web Locks đảm bảo tab sau chỉ gửi yêu cầu khi tab trước đã nhận cookie refresh token mới.
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_GATEWAY_URL || ''
const LOCK_NAME = 'kltn-admin-auth-refresh'

let inflight: Promise<string> | null = null

async function requestNewAccessToken(): Promise<string> {
  const fingerprint = await getDeviceFingerprint()
  const res = await axios.post(
    `${API_BASE_URL}/api/v1/auth/refresh`,
    {}, // refresh token đi kèm trong cookie HttpOnly
    // X-Client-App: ADMIN -> máy chủ đọc/ghi cookie riêng adminRefreshToken (không lẫn với phiên trang người dùng)
    { withCredentials: true, headers: { 'X-Client-Type': 'WEB', 'X-Client-App': 'ADMIN', 'X-Device-Fingerprint': fingerprint } }
  )
  const data = res.data?.data || res.data
  const accessToken: string | undefined = data?.accessToken || data?.token
  if (!accessToken) throw new Error('Không lấy được token truy cập từ máy chủ')
  const user = data?.user || store.getState().auth.user || extractUserFromToken(accessToken) || undefined
  store.dispatch(setCredentials({ token: accessToken, user }))
  return accessToken
}

/**
 * Làm mới access token. Gọi đồng thời nhiều lần chỉ gửi một yêu cầu; lỗi được ném ra nguyên vẹn (kèm error.response) để nơi
 * gọi phân biệt refresh token bị từ chối (401/403, phải đăng nhập lại) với lỗi mạng tạm thời.
 */
export function refreshAccessToken(): Promise<string> {
  if (inflight) return inflight
  const run = typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request(LOCK_NAME, () => requestNewAccessToken())
    : requestNewAccessToken()
  inflight = run.finally(() => {
    inflight = null
  })
  return inflight
}

/** Refresh token bị máy chủ từ chối hẳn (hết hạn, đã thu hồi): khi đó mới đăng xuất. */
export const isRefreshRejected = (err: any) => err?.response?.status === 401 || err?.response?.status === 403
