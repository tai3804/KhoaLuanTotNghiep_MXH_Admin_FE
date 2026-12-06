import React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface ErrorBoundaryProps {
  children: React.ReactNode
  /** Đổi giá trị này (ví dụ đường dẫn trang) thì trạng thái lỗi được xóa để vào được trang khác */
  resetKey?: string
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Một component con lỗi khi vẽ sẽ làm React gỡ cả cây giao diện và để lại màn hình trống/đen. Lớp này chặn lỗi ở vùng nội
 * dung, giữ nguyên thanh bên và thanh trên, và cho phép thử lại hoặc chuyển sang trang khác.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Giao diện gặp lỗi:', error, info.componentStack)
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="max-w-lg mx-auto mt-16 p-6 rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] shadow-xs text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-full bg-[#ffebe8] dark:bg-[#fa383e]/20 text-[#fa383e] flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">Trang gặp lỗi khi hiển thị</h3>
        <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] break-words">{this.state.error.message}</p>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0866FF] hover:bg-[#0055D6] text-white text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Thử lại
        </button>
      </div>
    )
  }
}

export default ErrorBoundary
