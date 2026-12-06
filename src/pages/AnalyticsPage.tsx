import React, { useEffect, useState } from 'react'
import {
  TrendingUp,
  Flame,
  Clock,
  Users,
  Calendar,
  FileDown,
  RefreshCw,
  Sparkles,
  Zap,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../store'
import {
  setHeatmap,
  setTrends,
  setDemographics,
  setLoading,
} from '../store/slices/analyticsSlice'
import { analyticsService } from '../services/analyticsService'
import AnalyticsHeader from '../components/analytics/AnalyticsHeader'
import AnalyticsKpiCards from '../components/analytics/AnalyticsKpiCards'
import ActivityHeatmap from '../components/analytics/ActivityHeatmap'
import TrendingHashtags from '../components/analytics/TrendingHashtags'
import TrendingTopics from '../components/analytics/TrendingTopics'
import DemographicsChart from '../components/analytics/DemographicsChart'
import AnalyticsExportModal from '../components/analytics/AnalyticsExportModal'
import { TrendingTopicsReport } from '../types/analytics'

// Bộ nhớ đệm ở mức module: quay lại trang trong thời gian ngắn thì hiện ngay, không gọi lại API
const FRESH_MS = 2 * 60 * 1000
let analyticsFetchedAt = 0
const topicsCache = new Map<number, { at: number; data: TrendingTopicsReport | null }>()

export const AnalyticsPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { heatmap, trends, demographics, isLoading } =
    useAppSelector((state) => state.analytics)
  const dashboardStats = useAppSelector((state) => state.dashboard.stats)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [topicDays, setTopicDays] = useState(7)
  const [topics, setTopics] = useState<TrendingTopicsReport | null>(topicsCache.get(7)?.data ?? null)
  const [topicsLoading, setTopicsLoading] = useState(!topicsCache.has(7))

  const loadTopics = async (days: number, force = false) => {
    const cached = topicsCache.get(days)
    if (cached) {
      setTopics(cached.data)
      setTopicsLoading(false)
      if (!force && Date.now() - cached.at < FRESH_MS) return
    } else {
      setTopicsLoading(true)
    }
    const data = await analyticsService.getTrendingTopics(days)
    topicsCache.set(days, { at: Date.now(), data })
    setTopics(data)
    setTopicsLoading(false)
  }

  useEffect(() => {
    loadTopics(topicDays)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicDays])

  const fetchData = async (force = false) => {
    if (!force && heatmap && Date.now() - analyticsFetchedAt < FRESH_MS) return
    // Đã có dữ liệu thì làm mới ngầm, không hiện khung tải
    if (!heatmap) {
      dispatch(setLoading(true))
    }
    try {
      const [heatmapData, trendsData, demoData] = await Promise.all([
        analyticsService.getHeatmap(),
        analyticsService.getTrendingHashtags(),
        analyticsService.getDemographics(),
      ])

      dispatch(setHeatmap(heatmapData))
      dispatch(setTrends(trendsData))
      dispatch(setDemographics(demoData))
      analyticsFetchedAt = Date.now()
    } catch (err) {
      console.error('Failed to load analytics data:', err)
    } finally {
      dispatch(setLoading(false))
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Range Controls */}
      <AnalyticsHeader
        onRefresh={() => {
          fetchData(true)
          loadTopics(topicDays, true)
        }}
        onOpenExport={() => setIsExportOpen(true)}
        isLoading={isLoading}
      />

      {/* KPI Overview Cards */}
      <AnalyticsKpiCards topics={topics} />

      {/* Heatmap Section */}
      <ActivityHeatmap data={heatmap} isLoading={isLoading} />

      {/* Chủ đề đang nổi: phát hiện nội dung bùng nổ, spam, quấy rối và xử lý ngay */}
      <TrendingTopics
        report={topics}
        days={topicDays}
        onDaysChange={setTopicDays}
        isLoading={topicsLoading}
        onChanged={() => loadTopics(topicDays, true)}
      />

      {/* Trending Hashtags Section */}
      <TrendingHashtags hashtags={trends} isLoading={isLoading} />

      {/* Demographics & Devices */}
      <DemographicsChart data={demographics} isLoading={isLoading} />

      {/* Export Modal */}
      <AnalyticsExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        heatmap={heatmap}
        trends={trends}
        demographics={demographics}
        stats={dashboardStats}
      />
    </div>
  )
}

export default AnalyticsPage
