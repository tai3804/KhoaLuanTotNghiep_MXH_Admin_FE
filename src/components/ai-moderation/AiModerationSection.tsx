import React, { useState, useEffect, useCallback, useRef } from 'react'
import { aiService } from '../../services/aiService'
import { AiModerationLog, SensitiveKeyword } from '../../types/ai'
import { useAppDispatch } from '../../store'
import { addToast } from '../../store/slices/toastSlice'
import AiLogsTable from './AiLogsTable'
import AiLogDetailModal from './AiLogDetailModal'
import ConfirmDialog from '../common/ConfirmDialog'
import AiKeywordsManager from './AiKeywordsManager'
import AiContentTester from './AiContentTester'
import { Sparkles, FileText, BookOpen, Cpu } from 'lucide-react'

// Bộ nhớ đệm ở mức module: quay lại trang hiển thị ngay dữ liệu cũ, không gọi lại API nếu còn mới.
const CACHE_TTL_MS = 2 * 60 * 1000
interface PageCache<T> {
  items: T[]
  page: number
  totalPages: number
  totalElements: number
}
export interface AiLogFilter {
  action: string
  severity: string
  targetType: string
  q: string
}
export interface KeywordFilter {
  keyword: string
  category: string
  severity: string
  status: string
}
const EMPTY_FILTER: AiLogFilter = { action: '', severity: '', targetType: '', q: '' }
const EMPTY_KW_FILTER: KeywordFilter = { keyword: '', category: '', severity: '', status: '' }
const cache: {
  filter: AiLogFilter
  kwFilter: KeywordFilter
  logs: PageCache<AiModerationLog> | null
  keywords: PageCache<SensitiveKeyword> | null
  at: number
} = { filter: EMPTY_FILTER, kwFilter: EMPTY_KW_FILTER, logs: null, keywords: null, at: 0 }

export const AiModerationSection: React.FC = () => {
  const dispatch = useAppDispatch()

  const [activeTab, setActiveTab] = useState<'logs' | 'keywords' | 'tester'>('logs')

  // Logs state
  const [logFilter, setLogFilter] = useState<AiLogFilter>(cache.filter)
  const [logs, setLogs] = useState<AiModerationLog[]>(cache.logs?.items ?? [])
  const [logsPage, setLogsPage] = useState(cache.logs?.page ?? 0)
  const [logsTotalPages, setLogsTotalPages] = useState(cache.logs?.totalPages ?? 1)
  const [logsTotalElements, setLogsTotalElements] = useState(cache.logs?.totalElements ?? 0)
  const [isLogsLoading, setIsLogsLoading] = useState(false)

  // Xem chi tiết / hoàn tác quyết định của AI
  const [viewLog, setViewLog] = useState<AiModerationLog | null>(null)
  const [undoTarget, setUndoTarget] = useState<AiModerationLog | null>(null)
  const [isUndoing, setIsUndoing] = useState(false)

  // Keywords state
  const [kwFilter, setKwFilter] = useState<KeywordFilter>(cache.kwFilter)
  const [keywords, setKeywords] = useState<SensitiveKeyword[]>(cache.keywords?.items ?? [])
  const [kwPage, setKwPage] = useState(cache.keywords?.page ?? 0)
  const [kwTotalPages, setKwTotalPages] = useState(cache.keywords?.totalPages ?? 1)
  const [kwTotalElements, setKwTotalElements] = useState(cache.keywords?.totalElements ?? 0)
  const [isKwLoading, setIsKwLoading] = useState(false)

  // Chỉ nhận kết quả của lần gọi mới nhất để đổi lọc/trang liên tục không bị kết quả cũ ghi đè
  const logsSeq = useRef(0)
  const kwSeq = useRef(0)

  const fetchLogs = useCallback(async (page: number, filter: AiLogFilter = cache.filter) => {
    const seq = ++logsSeq.current
    setIsLogsLoading(true)
    try {
      const data = await aiService.getLogs(page, 15, filter)
      if (seq !== logsSeq.current) return
      cache.filter = filter
      cache.logs = { items: data.content, page, totalPages: data.totalPages, totalElements: data.totalElements }
      setLogs(data.content)
      setLogsTotalPages(data.totalPages)
      setLogsTotalElements(data.totalElements)
      setLogsPage(page)
    } catch (e) {
      console.warn('Could not load AI logs:', e)
    } finally {
      if (seq === logsSeq.current) setIsLogsLoading(false)
    }
  }, [])

  const fetchKeywords = useCallback(async (page: number, filter: KeywordFilter = cache.kwFilter) => {
    const seq = ++kwSeq.current
    setIsKwLoading(true)
    try {
      const data = await aiService.getKeywords({ page, size: 15, ...filter })
      if (seq !== kwSeq.current) return
      cache.kwFilter = filter
      cache.keywords = { items: data.content, page, totalPages: data.totalPages, totalElements: data.totalElements }
      setKeywords(data.content)
      setKwTotalPages(data.totalPages)
      setKwTotalElements(data.totalElements)
      setKwPage(page)
    } catch (e) {
      console.warn('Could not load AI keywords:', e)
    } finally {
      if (seq === kwSeq.current) setIsKwLoading(false)
    }
  }, [])

  useEffect(() => {
    // Còn mới thì dùng luôn dữ liệu đã nhớ, không gọi lại
    if (cache.logs && cache.keywords && Date.now() - cache.at < CACHE_TTL_MS) return
    cache.at = Date.now()
    fetchLogs(cache.logs?.page ?? 0, cache.filter)
    fetchKeywords(cache.keywords?.page ?? 0, cache.kwFilter)
  }, [fetchLogs, fetchKeywords])

  const handleApproveKeyword = async (id: string) => {
    try {
      await aiService.approveKeyword(id)
      dispatch(
        addToast({
          type: 'success',
          title: 'Đã duyệt',
          message: 'Từ khóa do AI tự học đã được phê duyệt thành công.',
        })
      )
      fetchKeywords(kwPage, kwFilter)
    } catch (err) {
      dispatch(
        addToast({
          type: 'error',
          title: 'Lỗi',
          message: 'Không thể phê duyệt từ khóa.',
        })
      )
    }
  }

  const handleUndoAi = async () => {
    if (!undoTarget) return
    setIsUndoing(true)
    try {
      await aiService.undoAiAction(undoTarget)
      const done = { ...undoTarget, overriddenAt: new Date().toISOString() }
      setLogs((prev) => prev.map((l) => (l.id === done.id ? done : l)))
      if (cache.logs) cache.logs.items = cache.logs.items.map((l) => (l.id === done.id ? done : l))
      setViewLog((v) => (v && v.id === done.id ? done : v))
      dispatch(
        addToast({
          type: 'success',
          title: 'Đã hoàn tác',
          message: 'Bài viết đã được khôi phục. Báo cáo liên quan (nếu có) quay về "Chờ xử lý".',
        })
      )
      setUndoTarget(null)
    } catch {
      dispatch(addToast({ type: 'error', title: 'Lỗi', message: 'Không thể hoàn tác quyết định này (bài có thể đã được khôi phục hoặc bị xóa).' }))
    } finally {
      setIsUndoing(false)
    }
  }

  const handleRejectKeyword = async (id: string) => {
    try {
      await aiService.rejectKeyword(id)
      dispatch(
        addToast({
          type: 'success',
          title: 'Đã từ chối',
          message: 'Từ khóa được đưa vào danh sách an toàn, AI sẽ không học lại từ này.',
        })
      )
      fetchKeywords(kwPage, kwFilter)
    } catch {
      dispatch(addToast({ type: 'error', title: 'Lỗi', message: 'Không thể từ chối từ khóa.' }))
    }
  }

  const handleAddKeyword = async (data: {
    keyword: string
    category?: string
    severity?: string
  }) => {
    try {
      await aiService.addKeyword(data)
      dispatch(
        addToast({
          type: 'success',
          title: 'Đã thêm',
          message: `Từ khóa "${data.keyword}" đã được thêm vào bộ lọc AI.`,
        })
      )
      fetchKeywords(0, kwFilter)
      } catch (err) {
      dispatch(
        addToast({
          type: 'error',
          title: 'Lỗi',
          message: 'Không thể thêm từ khóa này.',
        })
      )
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pt-2 border-t border-[#E4E6EB] dark:border-[#393A3B]">
        <h2 className="text-xl font-black tracking-tight text-[#050505] dark:text-[#E4E6EB] flex items-center gap-2.5 pt-6">
          <Cpu className="w-6 h-6 text-[#0866FF] dark:text-[#2D88FF]" />
          Kiểm duyệt tự động AI
        </h2>
        <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-1">
          Hệ thống kiểm duyệt đa tầng kết hợp bộ lọc siêu tốc và trí tuệ nhân tạo Gemini AI
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#E4E6EB] dark:border-[#393A3B]">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 py-3.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'logs'
                ? 'border-[#0866FF] text-[#0866FF] dark:border-[#2D88FF] dark:text-[#2D88FF]'
                : 'border-transparent text-[#65676B] hover:text-[#050505] dark:text-[#B0B3B8] dark:hover:text-[#E4E6EB]'
            }`}
          >
            <FileText className="w-4 h-4" />
            Nhật ký kiểm duyệt ({logsTotalElements.toLocaleString()})
          </button>

          <button
            onClick={() => setActiveTab('keywords')}
            className={`flex items-center gap-2 py-3.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'keywords'
                ? 'border-[#0866FF] text-[#0866FF] dark:border-[#2D88FF] dark:text-[#2D88FF]'
                : 'border-transparent text-[#65676B] hover:text-[#050505] dark:text-[#B0B3B8] dark:hover:text-[#E4E6EB]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Từ điển & AI tự học ({kwTotalElements.toLocaleString()})
          </button>

          <button
            onClick={() => setActiveTab('tester')}
            className={`flex items-center gap-2 py-3.5 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'tester'
                ? 'border-[#0866FF] text-[#0866FF] dark:border-[#2D88FF] dark:text-[#2D88FF]'
                : 'border-transparent text-[#65676B] hover:text-[#050505] dark:text-[#B0B3B8] dark:hover:text-[#E4E6EB]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Thử nghiệm đánh giá trực tiếp
          </button>
        </nav>
      </div>

      {/* Tab Contents */}
      {activeTab === 'logs' && (
        <AiLogsTable
          logs={logs}
          isLoading={isLogsLoading}
          currentPage={logsPage}
          totalPages={logsTotalPages}
          totalElements={logsTotalElements}
          filter={logFilter}
          onFilterChange={(f) => {
            setLogFilter(f)
            fetchLogs(0, f)
          }}
          onPageChange={(p) => fetchLogs(p, logFilter)}
          onView={setViewLog}
          onUndo={setUndoTarget}
        />
      )}

      {activeTab === 'keywords' && (
        <AiKeywordsManager
          keywords={keywords}
          isLoading={isKwLoading}
          currentPage={kwPage}
          totalPages={kwTotalPages}
          totalElements={kwTotalElements}
          filter={kwFilter}
          onFilterChange={(f) => {
            setKwFilter(f)
            fetchKeywords(0, f)
          }}
          onPageChange={(p) => fetchKeywords(p, kwFilter)}
          onApprove={handleApproveKeyword}
          onReject={handleRejectKeyword}
          onAdd={handleAddKeyword}
        />
      )}

      {activeTab === 'tester' && <AiContentTester />}

      <AiLogDetailModal log={viewLog} onClose={() => setViewLog(null)} onUndo={setUndoTarget} isUndoing={isUndoing} />

      <ConfirmDialog
        isOpen={!!undoTarget}
        onClose={() => setUndoTarget(null)}
        onConfirm={handleUndoAi}
        title="Hoàn tác quyết định của AI"
        message={`Khôi phục bài viết mà AI đã ${undoTarget?.actionTaken === 'DELETE_POST' ? 'gỡ' : 'ẩn'}? Báo cáo liên quan (nếu có) sẽ quay về "Chờ xử lý" để bạn quyết định lại.`}
        confirmText="Hoàn tác"
        isDangerous
        isLoading={isUndoing}
      />
    </div>
  )
}
export default AiModerationSection
