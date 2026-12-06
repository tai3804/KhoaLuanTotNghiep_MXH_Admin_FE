import React from 'react'
import { Layers, Flame, AlertTriangle } from 'lucide-react'
import { TrendingTopicsReport } from '../../types/analytics'
import { isSuspiciousTopic } from './TrendingTopics'

interface AnalyticsKpiCardsProps {
  topics: TrendingTopicsReport | null
}

const Card: React.FC<{ icon: React.ReactNode; iconClass: string; title: string; value: React.ReactNode; note: string; noteClass?: string }> = ({
  icon,
  iconClass,
  title,
  value,
  note,
  noteClass = 'text-[#65676B] dark:text-[#B0B3B8]',
}) => (
  <div className="p-4 rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] shadow-xs flex items-center gap-3.5">
    <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${iconClass}`}>{icon}</div>
    <div className="min-w-0">
      <p className="text-xs font-bold text-[#65676B] dark:text-[#B0B3B8] uppercase tracking-wider">{title}</p>
      <h4 className="text-lg font-black text-[#050505] dark:text-[#E4E6EB] mt-0.5">{value}</h4>
      <span className={`text-[11px] truncate block ${noteClass}`}>{note}</span>
    </div>
  </div>
)

/**
 * Chỉ các chỉ số về chủ đề. Số liệu tổng, người dùng mới, người đang online thuộc trang Tổng quan; giờ cao điểm đã có ngay ở
 * bản đồ nhiệt phía dưới, nên không lặp lại ở đây.
 */
export const AnalyticsKpiCards: React.FC<AnalyticsKpiCardsProps> = ({ topics }) => {
  const all = topics?.topics ?? []
  const burst = all.filter((t) => t.trending)
  const burstPosts = burst.reduce((sum, t) => sum + t.posts, 0)
  const suspicious = all.filter(isSuspiciousTopic)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <Card
        icon={<Layers className="w-5 h-5" />}
        iconClass="bg-[#E7F3FF] dark:bg-[#0866FF]/20 text-[#0866FF]"
        title="Chủ Đề Phát Hiện"
        value={all.length}
        note={topics ? `Từ ${topics.totalPosts} bài trong ${topics.days} ngày` : 'Chưa có dữ liệu chủ đề'}
      />
      <Card
        icon={<Flame className="w-5 h-5" />}
        iconClass="bg-amber-500/10 text-[#F5C33B]"
        title="Chủ Đề Bùng Nổ"
        value={burst.length}
        note={burst.length > 0 ? `${burstPosts.toLocaleString()} bài viết thuộc các chủ đề này` : 'Chưa có chủ đề bùng nổ'}
      />
      <Card
        icon={<AlertTriangle className="w-5 h-5" />}
        iconClass={suspicious.length > 0 ? 'bg-[#ffebe8] dark:bg-[#fa383e]/20 text-[#fa383e]' : 'bg-emerald-500/10 text-[#31A24C]'}
        title="Nghi Spam / Nội Dung Lặp"
        value={suspicious.length}
        note={suspicious.length > 0 ? 'Cần xem và xử lý bên dưới' : 'Không có dấu hiệu bất thường'}
        noteClass={suspicious.length > 0 ? 'text-[#fa383e] font-bold' : undefined}
      />
    </div>
  )
}

export default AnalyticsKpiCards
