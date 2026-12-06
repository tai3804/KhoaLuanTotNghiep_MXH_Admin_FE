import React from 'react'
import { TrendingUp, RefreshCw, FileDown } from 'lucide-react'
import Button from '../common/Button'

interface AnalyticsHeaderProps {
  onRefresh: () => void
  onOpenExport: () => void
  isLoading?: boolean
}

export const AnalyticsHeader: React.FC<AnalyticsHeaderProps> = ({
  onRefresh,
  onOpenExport,
  isLoading = false,
}) => {

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#E7F3FF] dark:bg-[#0866FF]/20 text-[#0866FF] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#050505] dark:text-[#E4E6EB] tracking-tight">
              Phân Tích & Giám Sát Xu Hướng Cộng Đồng
            </h2>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-0.5">
              Chủ đề đang nổi và dấu hiệu bất thường, khung giờ cao điểm, hashtag và thiết bị truy cập
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          title="Làm mới số liệu"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Làm mới
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={onOpenExport}
          leftIcon={<FileDown className="w-4 h-4" />}
        >
          Xuất Báo Cáo
        </Button>
      </div>
    </div>
  )
}

export default AnalyticsHeader

