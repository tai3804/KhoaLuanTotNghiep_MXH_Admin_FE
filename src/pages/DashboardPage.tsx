import React, { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../store'
import {
  setStats,
  setChartsData,
  setLoading,
} from '../store/slices/dashboardSlice'
import { setReports } from '../store/slices/reportSlice'
import { dashboardService } from '../services/dashboardService'
import { reportService } from '../services/reportService'
import DashboardMetrics from '../components/dashboard/DashboardMetrics'
import AnalyticsCharts from '../components/dashboard/AnalyticsCharts'
import CategoryPieChart from '../components/dashboard/CategoryPieChart'
import RecentActivity from '../components/dashboard/RecentActivity'
import TodoPanel from '../components/dashboard/TodoPanel'
import InteractionChart from '../components/dashboard/InteractionChart'
import { DashboardSkeleton } from '../components/common/Skeleton'

export const DashboardPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { stats, userGrowth, interactions, reportCategories, isLoading } = useAppSelector(
    (state) => state.dashboard
  )
  const reports = useAppSelector((state) => state.report.reports)

  useEffect(() => {
    const fetchData = async () => {
      // Instant 0ms render if data already exists in Redux, only load skeleton on first open
      if (!stats) {
        dispatch(setLoading(true))
      }
      try {
        const [statsData, growthData, interData, catData, reportsData] =
          await Promise.all([
            dashboardService.getStats(),
            dashboardService.getUserGrowthStats(),
            dashboardService.getInteractionStats(),
            dashboardService.getReportCategories(),
            reportService.getAllReports(),
          ])

        dispatch(setStats(statsData))
        dispatch(
          setChartsData({
            userGrowth: growthData,
            interactions: interData,
            reportCategories: catData,
          })
        )
        dispatch(setReports(reportsData))
      } catch (err) {
        console.error('Failed to load dashboard data:', err)
      } finally {
        dispatch(setLoading(false))
      }
    }

    fetchData()
  }, [dispatch])

  if (isLoading && !stats) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-[#050505] dark:text-[#e4e6eb] tracking-tight">
            Bảng Điều Khiển Tổng Quan
          </h2>
          <p className="text-xs text-[#65676b] dark:text-[#b0b3b8] mt-1">
            Đang tải dữ liệu số liệu hệ thống...
          </p>
        </div>
        <DashboardSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <h2 className="text-xl font-bold text-[#050505] dark:text-[#e4e6eb] tracking-tight">
          Bảng Điều Khiển Tổng Quan
        </h2>
        <p className="text-xs text-[#65676b] dark:text-[#b0b3b8] mt-1">
          Theo dõi số liệu tăng trưởng, tương tác và báo cáo vi phạm toàn hệ thống mạng xã hội
        </p>
      </div>

      {/* KPI Stat Cards */}
      <DashboardMetrics stats={stats} isLoading={isLoading} />

      {/* Hoạt động nội dung theo ngày + việc cần xử lý */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <InteractionChart data={interactions} />
        </div>
        <div>
          <TodoPanel stats={stats} reports={reports} />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AnalyticsCharts data={userGrowth} />
        </div>
        <div>
          <CategoryPieChart data={reportCategories} />
        </div>
      </div>

      {/* Recent Activity */}
      <RecentActivity reports={reports} />
    </div>
  )
}

export default DashboardPage

