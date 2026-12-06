import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, ShieldCheck, Inbox } from 'lucide-react'
import { Report } from '../../types/report'
import { DashboardStats } from '../../types/dashboard'

export interface TodoPanelProps {
  stats: DashboardStats | null
  reports: Report[]
}

const waitingText = (iso: string) => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 60) return `${minutes} phút`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} giờ`
  return `${Math.floor(minutes / (60 * 24))} ngày`
}

/** Việc admin cần làm ngay: số báo cáo đang chờ và báo cáo chờ lâu nhất. */
export const TodoPanel: React.FC<TodoPanelProps> = ({ stats, reports }) => {
  const pending = stats?.pendingReports ?? 0
  const oldest = reports
    .filter((r) => r.status === 'PENDING' && r.createdAt)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0]

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-[#242526] border border-[#e4e6eb] dark:border-[#393a3b] shadow-xs flex flex-col h-full">
      <h3 className="text-base font-bold text-[#050505] dark:text-[#e4e6eb]">Việc Cần Xử Lý</h3>
      <p className="text-xs text-[#65676b] dark:text-[#b0b3b8] mt-0.5">Hàng đợi kiểm duyệt hiện tại</p>

      {pending === 0 ? (
        <div className="flex-1 py-8 flex flex-col items-center justify-center gap-2 text-[#65676b] dark:text-[#b0b3b8]">
          <ShieldCheck className="w-9 h-9 text-[#31a24c]/60" />
          <span className="text-xs font-medium">Không có báo cáo nào đang chờ</span>
        </div>
      ) : (
        <div className="flex-1 mt-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ffebe8] text-[#fa383e] dark:bg-[#fa383e]/20 flex items-center justify-center">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-[#050505] dark:text-[#e4e6eb] leading-tight">{pending.toLocaleString()}</p>
              <p className="text-xs text-[#65676b] dark:text-[#b0b3b8]">báo cáo chờ duyệt</p>
            </div>
          </div>
          {oldest && (
            <div className="flex items-start gap-2 text-xs text-[#65676b] dark:text-[#b0b3b8] p-3 rounded-xl bg-[#f0f2f5] dark:bg-[#18191a]">
              <Clock className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Báo cáo chờ lâu nhất: <b className="text-[#050505] dark:text-[#e4e6eb]">{waitingText(oldest.createdAt)}</b>
                {' '}({oldest.targetType} #{oldest.id})
              </span>
            </div>
          )}
        </div>
      )}

      <Link
        to="/reports"
        className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0866ff] hover:bg-[#0055d6] text-white text-sm font-semibold py-2.5 transition-colors"
      >
        Vào trang kiểm duyệt <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  )
}

export default TodoPanel
