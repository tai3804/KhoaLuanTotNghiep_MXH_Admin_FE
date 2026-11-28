import React, { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../store'
import { logout, setLoading } from '../../store/slices/authSlice'
import { refreshAccessToken } from '../../services/tokenRefresh'
import Logo from '../common/Logo'

export interface ProtectedRouteProps {
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const dispatch = useAppDispatch()
  const { token, isAuthenticated, isLoading } = useAppSelector((state) => state.auth)
  const location = useLocation()
  const [checkingAuth, setCheckingAuth] = useState<boolean>(!token)

  useEffect(() => {
    let isMounted = true

    const verifySession = async () => {
      if (token) {
        setCheckingAuth(false)
        dispatch(setLoading(false))
        return
      }

      // Mở trang / tải lại: chưa có access token trong bộ nhớ thì lấy bằng cookie refresh token (qua điểm làm mới duy nhất,
      // nên React StrictMode chạy effect hai lần cũng chỉ gửi một yêu cầu)
      try {
        await refreshAccessToken()
      } catch {
        if (isMounted) {
          dispatch(logout())
        }
      } finally {
        if (isMounted) {
          setCheckingAuth(false)
          dispatch(setLoading(false))
        }
      }
    }

    verifySession()

    return () => {
      isMounted = false
    }
  }, [token, dispatch])

  // Không còn hẹn giờ làm mới hay làm mới khi quay lại tab: access token hết hạn thì yêu cầu kế tiếp nhận 401 và interceptor
  // (services/api.ts) làm mới qua cùng một điểm duy nhất rồi gửi lại, nên không có hai yêu cầu refresh chạy song song.

  if (checkingAuth || isLoading) {
    return (
      <div className="min-h-screen w-screen bg-[#F0F2F5] dark:bg-[#18191A] flex flex-col items-center justify-center text-[#050505] dark:text-[#E4E6EB] gap-4 transition-colors">
        <div className="relative flex items-center justify-center">
          <Logo size="lg" />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-32 h-1.5 bg-[#E4E6EB] dark:bg-[#3A3B3C] rounded-full overflow-hidden">
            <div className="w-full h-full bg-[#0866FF] animate-indeterminate" />
          </div>
          <span className="text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8]">
            Đang xác thực quyền Admin...
          </span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated && !token) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}

export default ProtectedRoute

