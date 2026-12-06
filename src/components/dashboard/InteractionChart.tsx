import React from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { Activity } from 'lucide-react'
import { InteractionStat } from '../../types/dashboard'
import { useAppSelector } from '../../store'

export interface InteractionChartProps {
  data: InteractionStat[]
}

/** Bài viết, bình luận, lượt thích theo từng ngày gần đây. */
export const InteractionChart: React.FC<InteractionChartProps> = ({ data }) => {
  const isDark = useAppSelector((state) => state.theme.isDark)

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-[#242526] border border-[#e4e6eb] dark:border-[#393a3b] shadow-xs">
      <h3 className="text-base font-bold text-[#050505] dark:text-[#e4e6eb]">Hoạt Động Nội Dung Theo Ngày</h3>
      <p className="text-xs text-[#65676b] dark:text-[#b0b3b8] mt-0.5 mb-6">Bài viết, bình luận và lượt thích mới mỗi ngày</p>

      <div className="h-72 w-full flex items-center justify-center">
        {data.length === 0 ? (
          <div className="flex flex-col items-center gap-2 text-[#65676b] dark:text-[#b0b3b8]">
            <Activity className="w-8 h-8 opacity-40" />
            <span className="text-xs">Chưa có dữ liệu hoạt động</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#393a3b' : '#f0f2f5'} vertical={false} />
              <XAxis dataKey="date" stroke={isDark ? '#b0b3b8' : '#8a8d91'} fontSize={12} tickLine={false} />
              <YAxis stroke={isDark ? '#b0b3b8' : '#8a8d91'} fontSize={12} tickLine={false} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: isDark ? '#3a3b3c55' : '#f0f2f588' }}
                contentStyle={{
                  backgroundColor: isDark ? '#242526' : '#ffffff',
                  borderColor: isDark ? '#393a3b' : '#e4e6eb',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: isDark ? '#e4e6eb' : '#050505',
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="posts" name="Bài viết" fill="#0866ff" radius={[4, 4, 0, 0]} />
              <Bar dataKey="comments" name="Bình luận" fill="#31a24c" radius={[4, 4, 0, 0]} />
              <Bar dataKey="likes" name="Lượt thích" fill="#f5c33b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

export default InteractionChart
