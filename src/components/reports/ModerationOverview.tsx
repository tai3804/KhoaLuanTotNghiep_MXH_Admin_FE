import React, { useEffect, useState } from 'react'
import { Flag, Clock, Bot, CheckCheck } from 'lucide-react'
import { aiService } from '../../services/aiService'
import { AiStats } from '../../types/ai'
import { Report } from '../../types/report'

interface Props {
  reports: Report[]
  isLoading?: boolean
}

// Nhớ thống kê AI để quay lại trang không phải tải lại
const STATS_TTL_MS = 2 * 60 * 1000
let statsCache: { data: AiStats; at: number } | null = null

export const ModerationOverview: React.FC<Props> = ({ reports, isLoading = false }) => {
  const [ai, setAi] = useState<AiStats | null>(statsCache?.data ?? null)

  useEffect(() => {
    if (statsCache && Date.now() - statsCache.at < STATS_TTL_MS) return
    aiService
      .getStats()
      .then((data) => {
        statsCache = { data, at: Date.now() }
        setAi(data)
      })
      .catch((e) => console.warn('Could not load AI stats:', e))
  }, [])

  const total = reports.length
  const pending = reports.filter((r) => r.status === 'PENDING').length
  const resolved = reports.filter((r) => r.status === 'RESOLVED').length
  const dismissed = reports.filter((r) => r.status === 'DISMISSED').length
  const handledRate = total > 0 ? Math.round(((resolved + dismissed) / total) * 100) : 0

  const items = [
    {
      label: 'Tổng báo cáo vi phạm',
      value: total.toLocaleString(),
      description: `${resolved} đã giải quyết · ${dismissed} bác bỏ`,
      icon: Flag,
      iconBg: 'bg-[#E7F3FF] dark:bg-[#0866FF]/15 text-[#0866FF] dark:text-[#2D88FF]',
      textColor: 'text-[#0866FF] dark:text-[#2D88FF]',
      loading: isLoading && total === 0,
    },
    {
      label: 'Cần xử lý',
      value: pending.toLocaleString(),
      description: pending > 0 ? 'Báo cáo đang chờ quản trị viên' : 'Không còn báo cáo tồn đọng',
      icon: Clock,
      iconBg: 'bg-[#FEE2E2] dark:bg-[#FA383E]/15 text-[#FA383E]',
      textColor: 'text-[#FA383E]',
      loading: isLoading && total === 0,
    },
    {
      label: 'AI duyệt tự động',
      value: (ai?.totalFlagged ?? 0).toLocaleString(),
      description: ai ? `Trên ${ai.totalEvaluations.toLocaleString()} lượt AI đánh giá` : 'Gỡ, ẩn hoặc cảnh cáo tự động',
      icon: Bot,
      iconBg: 'bg-[#FEF3C7] dark:bg-[#F5C33B]/15 text-[#B78103] dark:text-[#F5C33B]',
      textColor: 'text-[#B78103] dark:text-[#F5C33B]',
      loading: !ai,
    },
    {
      label: 'Tỷ lệ báo cáo đã xử lý',
      value: `${handledRate}%`,
      description: `${resolved + dismissed}/${total} báo cáo đã có kết quả`,
      icon: CheckCheck,
      iconBg: 'bg-[#DCFCE7] dark:bg-[#31A24C]/15 text-[#31A24C]',
      textColor: 'text-[#31A24C]',
      loading: isLoading && total === 0,
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <div
            key={item.label}
            className="bg-white dark:bg-[#242526] rounded-2xl p-5 border border-[#E4E6EB] dark:border-[#393A3B] shadow-xs hover:shadow-md transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65676B] dark:text-[#B0B3B8]">
                {item.label}
              </span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
            <p className={`mt-3 text-2xl lg:text-3xl font-bold tracking-tight ${item.textColor}`}>
              {item.loading ? (
                <span className="inline-block w-16 h-7 bg-[#E4E6EB] dark:bg-[#3A3B3C] rounded-md animate-pulse" />
              ) : (
                item.value
              )}
            </p>
            <p className="mt-1.5 text-xs text-[#65676B] dark:text-[#B0B3B8] line-clamp-1">{item.description}</p>
          </div>
        )
      })}
    </div>
  )
}

export default ModerationOverview
