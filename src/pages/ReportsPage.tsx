import React, { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store'
import {
  setReports,
  setSelectedReport,
  setFilter,
  resolveReportSuccess,
  setLoading,
  setActionLoading,
} from '../store/slices/reportSlice'
import { deletePostSuccess } from '../store/slices/postSlice'
import { addToast } from '../store/slices/toastSlice'
import { reportService } from '../services/reportService'
import { postService } from '../services/postService'
import { playNotificationSound } from '../utils/soundAlert'
import ReportFilterBar from '../components/reports/ReportFilterBar'
import ReportTable from '../components/reports/ReportTable'
import ResolveReportModal from '../components/reports/ResolveReportModal'
import Pagination from '../components/common/Pagination'
import PostAppealsPanel from '../components/reports/PostAppealsPanel'
import { appealService, PostAppeal } from '../services/appealService'
import { reasonLabel } from '../components/reports/labels'
import ModerationOverview from '../components/reports/ModerationOverview'
import AiModerationSection from '../components/ai-moderation/AiModerationSection'

export const ReportsPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const [searchParams] = useSearchParams()
  const { reports, selectedReport, filter, isLoading, actionLoading } =
    useAppSelector((state) => state.report)

  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false)

  // Kháng nghị bài viết bị ẩn/gỡ do kiểm duyệt (tác giả gửi từ Hộp thư hỗ trợ)
  const [view, setView] = useState<'reports' | 'appeals'>('reports')
  const [appeals, setAppeals] = useState<PostAppeal[]>([])
  const [appealsLoading, setAppealsLoading] = useState(true)
  const [reviewing, setReviewing] = useState(false)

  useEffect(() => {
    appealService
      .getPostAppeals()
      .then(setAppeals)
      .catch((e) => console.warn('Failed to load post appeals:', e))
      .finally(() => setAppealsLoading(false))
  }, [])

  const handleReviewAppeal = async (appeal: PostAppeal, approved: boolean, note: string) => {
    setReviewing(true)
    try {
      await appealService.reviewPostAppeal(appeal.postId, approved, note)
      setAppeals((prev) => prev.filter((a) => a.postId !== appeal.postId))
      reportService.invalidateTargetDetail('POST', appeal.postId)
      dispatch(
        addToast({
          type: 'success',
          title: approved ? 'Đã khôi phục bài viết' : 'Đã bác bỏ kháng nghị',
          message: approved ? 'Kháng nghị được chấp nhận và tác giả đã được thông báo.' : 'Quyết định xử lý được giữ nguyên.',
        })
      )
    } catch {
      dispatch(addToast({ type: 'error', title: 'Thất bại', message: 'Không thể xử lý kháng nghị này.' }))
    } finally {
      setReviewing(false)
    }
  }

  useEffect(() => {
    const fetchReports = async () => {
      if (reports.length === 0) {
        dispatch(setLoading(true))
      }
      try {
        const data = await reportService.getAllReports()
        dispatch(setReports(data))
      } catch (e) {
        console.error('Failed to load reports:', e)
        if (reports.length === 0) {
          dispatch(setReports([]))
        }
      } finally {
        dispatch(setLoading(false))
      }
    }
    fetchReports()
  }, [dispatch, reports.length])

  const highlightedReportId = searchParams.get('reportId')

  // Mỗi lần vào trang mặc định xem "Chờ xử lý" (trừ khi mở từ thông báo một báo cáo cụ thể)
  useEffect(() => {
    dispatch(setFilter({ targetType: 'ALL', status: highlightedReportId ? 'ALL' : 'PENDING', searchQuery: '', page: 1 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesType =
        !filter.targetType ||
        filter.targetType === 'ALL' ||
        r.targetType === filter.targetType

      const matchesStatus =
        !filter.status ||
        filter.status === 'ALL' ||
        r.status === filter.status

      const q = (filter.searchQuery || '').trim().toLowerCase()
      const matchesSearch =
        !q ||
        [
          String(r.id),
          r.targetId,
          r.reason,
          reasonLabel(String(r.reason)),
          r.description,
          r.reporter?.fullName,
          r.reporter?.username,
          r.appealMessage,
        ].some((v) => (v || '').toLowerCase().includes(q))

      return matchesType && matchesStatus && matchesSearch
    })
  }, [reports, filter])

  // Tự chuyển tới trang chứa báo cáo được chọn từ thông báo
  useEffect(() => {
    if (!highlightedReportId || reports.length === 0) return
    const target = reports.find((r) => String(r.id) === String(highlightedReportId))
    if (!target) return
    if (filter.status && filter.status !== 'ALL' && target.status !== filter.status) {
      dispatch(setFilter({ status: 'ALL', page: 1 }))
      return
    }
    const index = filteredReports.findIndex((r) => String(r.id) === String(highlightedReportId))
    if (index !== -1) {
      const targetPage = Math.floor(index / filter.limit) + 1
      if (targetPage !== filter.page) dispatch(setFilter({ page: targetPage }))
    }
  }, [highlightedReportId, reports, filteredReports, filter.status, filter.limit, filter.page, dispatch])

  const paginatedReports = useMemo(() => {
    const start = (filter.page - 1) * filter.limit
    return filteredReports.slice(start, start + filter.limit)
  }, [filteredReports, filter.page, filter.limit])

  const handleResolve = async (
    reportId: string | number,
    deleteTarget: boolean,
    action: string
  ) => {
    dispatch(setActionLoading(true))
    try {
      await reportService.resolveReport({
        reportId,
        deleteTarget,
        action: action as any,
      })

      if (deleteTarget && selectedReport?.targetType === 'POST') {
        await postService.deletePost(selectedReport.targetId)
        dispatch(deletePostSuccess(selectedReport.targetId))
      }

      if (selectedReport) reportService.invalidateTargetDetail(selectedReport.targetType, selectedReport.targetId)
      const newStatus = action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED'
      dispatch(resolveReportSuccess({ reportId, status: newStatus }))
      playNotificationSound()

      dispatch(
        addToast({
          type: 'success',
          title: 'Đã xử lý báo cáo',
          message:
            action === 'DISMISS'
              ? 'Đã bác bỏ báo cáo vi phạm.'
              : 'Đã xử lý và gỡ nội dung vi phạm thành công.',
        })
      )
      setIsResolveModalOpen(false)
    } catch {
      dispatch(
        addToast({
          type: 'error',
          title: 'Thất bại',
          message: 'Không thể xử lý báo cáo này.',
        })
      )
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-[#050505] dark:text-[#E4E6EB] tracking-tight">
          Trung Tâm Kiểm Duyệt
        </h2>
        <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-1">
          Xử lý báo cáo vi phạm từ thành viên và theo dõi kiểm duyệt tự động của AI
        </p>
      </div>

      <ModerationOverview reports={reports} isLoading={isLoading} />

      {/* Chuyển giữa báo cáo của người dùng và kháng nghị của tác giả */}
      <div className="flex items-center gap-1 border-b border-[#E4E6EB] dark:border-[#393A3B]">
        {[
          { id: 'reports' as const, label: 'Báo cáo vi phạm', count: reports.filter((r) => r.status === 'PENDING').length },
          { id: 'appeals' as const, label: 'Kháng nghị bài viết', count: appeals.length },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setView(t.id)}
            className={`flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              view === t.id
                ? 'border-[#0866FF] text-[#0866FF] dark:border-[#2D88FF] dark:text-[#2D88FF]'
                : 'border-transparent text-[#65676B] hover:text-[#050505] dark:text-[#B0B3B8] dark:hover:text-[#E4E6EB]'
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#FA383E] text-white text-[11px] font-bold flex items-center justify-center">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {view === 'appeals' ? (
        <PostAppealsPanel appeals={appeals} isLoading={appealsLoading} isReviewing={reviewing} onReview={handleReviewAppeal} />
      ) : (
        <>
      <ReportFilterBar
        filter={filter}
        onChange={(newFilter) => dispatch(setFilter(newFilter))}
      />

      <ReportTable
        reports={paginatedReports}
        isLoading={isLoading}
        highlightId={highlightedReportId || undefined}
        onResolveClick={(report) => {
          dispatch(setSelectedReport(report))
          setIsResolveModalOpen(true)
        }}
      />

      <Pagination
        currentPage={filter.page}
        totalItems={filteredReports.length}
        pageSize={filter.limit}
        onPageChange={(page) => dispatch(setFilter({ page }))}
      />
        </>
      )}

      <ResolveReportModal
        report={selectedReport}
        isOpen={isResolveModalOpen}
        isLoading={actionLoading}
        onClose={() => setIsResolveModalOpen(false)}
        onResolve={handleResolve}
      />

      {/* Kiểm duyệt tự động AI nằm bên dưới để quản trị viên quản lý cùng chỗ */}
      {view === 'reports' && <AiModerationSection />}
    </div>
  )
}

export default ReportsPage

