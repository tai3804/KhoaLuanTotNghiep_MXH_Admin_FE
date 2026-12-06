import React, { useEffect, useRef, useState } from 'react'
import { SensitiveKeyword } from '../../types/ai'
import Pagination from '../common/Pagination'
import { Plus, Check, X, Sparkles, Search, ChevronUp } from 'lucide-react'

interface Props {
  keywords: SensitiveKeyword[]
  isLoading: boolean
  currentPage: number
  totalPages: number
  totalElements: number
  onPageChange: (page: number) => void
  filter: { keyword: string; category: string; severity: string; status: string }
  onFilterChange: (filter: { keyword: string; category: string; severity: string; status: string }) => void
  onApprove: (id: string) => Promise<void>
  onReject: (id: string) => Promise<void>
  onAdd: (data: { keyword: string; category?: string; severity?: string }) => Promise<void>
}

export const AiKeywordsManager: React.FC<Props> = ({
  keywords,
  isLoading,
  currentPage,
  totalPages,
  totalElements,
  onPageChange,
  filter,
  onFilterChange,
  onApprove,
  onReject,
  onAdd,
}) => {
  const [newWord, setNewWord] = useState('')
  const [category, setCategory] = useState('PROFANITY')
  const [severity, setSeverity] = useState('MEDIUM')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  // Ô tìm kiếm gõ tới đâu gọi lọc sau 400ms để không bắn API theo từng phím
  const [search, setSearch] = useState(filter.keyword)
  const filterRef = useRef(filter)
  filterRef.current = filter
  useEffect(() => {
    if (search.trim() === filterRef.current.keyword) return
    const t = setTimeout(() => onFilterChange({ ...filterRef.current, keyword: search.trim() }), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const filterActive = !!(filter.keyword || filter.category || filter.severity || filter.status)
  const selectCls =
    'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] px-3 py-2 rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] outline-none focus:border-[#0866FF] transition-all cursor-pointer'

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newWord.trim() || isSubmitting) return

    setIsSubmitting(true)
    try {
      await onAdd({
        keyword: newWord.trim().toLowerCase(),
        category,
        severity,
      })
      setNewWord('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleApproveClick = async (id: string, reject = false) => {
    setApprovingId(id)
    try {
      await (reject ? onReject(id) : onApprove(id))
    } finally {
      setApprovingId(null)
    }
  }

  return (
    <div className="bg-white dark:bg-[#242526] rounded-2xl border border-[#E4E6EB] dark:border-[#393A3B] shadow-xs overflow-hidden">
      <div className="p-5 border-b border-[#E4E6EB] dark:border-[#393A3B]">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
              Từ điển nhạy cảm & Từ khóa AI tự học
            </h3>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-0.5">
              Danh sách từ khóa cấm nạp sẵn và từ lóng mới do Gemini AI phát hiện trong quá trình kiểm duyệt
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8]">
              {totalElements} từ khóa
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0866FF] hover:bg-[#0055D6] rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              {showAddForm ? <ChevronUp className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showAddForm ? 'Đóng' : 'Thêm từ khóa mới'}
            </button>
          </div>
        </div>

        {/* Form thêm từ khóa: ẩn mặc định để không nhầm với bộ lọc của bảng */}
        {showAddForm && (
        <form onSubmit={handleAddSubmit} className="mt-4 p-4 rounded-xl border border-dashed border-[#CED0D4] dark:border-[#4E4F50] bg-[#F7F8FA] dark:bg-[#18191A] flex flex-wrap gap-2.5 items-center">
          <span className="w-full text-xs font-bold text-[#65676B] dark:text-[#B0B3B8] uppercase tracking-wider">
            Thêm từ khóa mới vào bộ lọc (chọn danh mục và mức độ cho từ này)
          </span>
          <input
            type="text"
            placeholder="Nhập từ khóa mới..."
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            className="flex-1 min-w-[200px] px-3.5 py-2 text-sm rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] focus:outline-none focus:ring-2 focus:ring-[#0866FF]/20 focus:border-[#0866FF]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#0866FF]/20"
          >
            <option value="PROFANITY">PROFANITY (Tục tĩu)</option>
            <option value="HATE_SPEECH">HATE_SPEECH (Thù ghét)</option>
            <option value="HARASSMENT">HARASSMENT (Quấy rối)</option>
            <option value="SEXUAL">SEXUAL (18+)</option>
            <option value="VIOLENCE">VIOLENCE (Bạo lực)</option>
            <option value="SPAM_SCAM">SPAM_SCAM (Lừa đảo)</option>
          </select>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="px-3 py-2 text-sm rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#0866FF]/20"
          >
            <option value="LOW">Mức thấp (LOW)</option>
            <option value="MEDIUM">Mức trung bình (MEDIUM)</option>
            <option value="HIGH">Mức cao (HIGH)</option>
            <option value="CRITICAL">Nghiêm trọng (CRITICAL)</option>
          </select>
          <button
            type="submit"
            disabled={!newWord.trim() || isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0866FF] hover:bg-[#0055D6] disabled:opacity-50 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            {isSubmitting ? 'Đang thêm...' : 'Thêm từ khóa'}
          </button>
        </form>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-[#E4E6EB] dark:border-[#393A3B]">
        <div className="relative">
          <Search className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm từ khóa..."
            className="pl-9 pr-3 py-2 w-56 text-xs font-semibold rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] outline-none focus:border-[#0866FF]"
          />
        </div>
        <select value={filter.status} onChange={(e) => onFilterChange({ ...filter, status: e.target.value })} className={selectCls}>
          <option value="">Mọi trạng thái</option>
          <option value="ACTIVE">Đang áp dụng</option>
          <option value="PENDING_REVIEW">Chờ phê duyệt</option>
          <option value="WHITELISTED">Danh sách an toàn</option>
        </select>
        <select value={filter.category} onChange={(e) => onFilterChange({ ...filter, category: e.target.value })} className={selectCls}>
          <option value="">Mọi danh mục</option>
          <option value="PROFANITY">PROFANITY</option>
          <option value="HATE_SPEECH">HATE_SPEECH</option>
          <option value="HARASSMENT">HARASSMENT</option>
          <option value="SEXUAL">SEXUAL</option>
          <option value="VIOLENCE">VIOLENCE</option>
          <option value="SPAM_SCAM">SPAM_SCAM</option>
        </select>
        <select value={filter.severity} onChange={(e) => onFilterChange({ ...filter, severity: e.target.value })} className={selectCls}>
          <option value="">Mọi mức độ</option>
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
          <option value="CRITICAL">CRITICAL</option>
        </select>
        {filterActive && (
          <button
            onClick={() => {
              setSearch('')
              onFilterChange({ keyword: '', category: '', severity: '', status: '' })
            }}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#fa383e] bg-[#ffebe8] dark:bg-[#fa383e]/15 hover:bg-[#ffd9d4] transition-all cursor-pointer"
          >
            Xóa lọc
          </button>
        )}
      </div>

      <div className={`overflow-x-auto min-h-[640px] transition-opacity ${isLoading && keywords.length > 0 ? 'opacity-50 pointer-events-none' : ''}`}>
        <table className="w-full text-left text-sm text-[#050505] dark:text-[#E4E6EB]">
          <thead className="bg-[#F0F2F5]/80 dark:bg-[#18191A]/80 text-[11px] uppercase font-bold text-[#65676B] dark:text-[#B0B3B8] border-b border-[#E4E6EB] dark:border-[#393A3B]">
            <tr>
              <th className="px-5 py-3.5">Từ khóa</th>
              <th className="px-5 py-3.5">Nguồn gốc</th>
              <th className="px-5 py-3.5">Danh mục</th>
              <th className="px-5 py-3.5">Mức độ</th>
              <th className="px-5 py-3.5 text-center">Số lần kích hoạt</th>
              <th className="px-5 py-3.5">Trạng thái</th>
              <th className="px-5 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E6EB] dark:divide-[#393A3B]">
            {isLoading && keywords.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-[#65676B] dark:text-[#B0B3B8]">
                  Đang tải từ khóa...
                </td>
              </tr>
            ) : keywords.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-[#65676B] dark:text-[#B0B3B8]">
                  Chưa có từ khóa nào trong danh sách.
                </td>
              </tr>
            ) : (
              keywords.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[#F0F2F5]/70 dark:hover:bg-[#3A3B3C]/40 transition-colors"
                >
                  <td className="px-5 py-3.5 font-bold text-[#050505] dark:text-[#E4E6EB]">
                    {item.keyword}
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {item.isAutoLearned ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E7F3FF] text-[#0866FF] dark:bg-[#0866FF]/20 dark:text-[#2D88FF]">
                        <Sparkles className="w-3 h-3" />
                        AI tự học
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F0F2F5] text-[#65676B] dark:bg-[#3A3B3C] dark:text-[#B0B3B8]">
                        Quản trị viên
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#65676B] dark:text-[#B0B3B8]">{item.category}</td>
                  <td className="px-5 py-3.5 text-xs font-mono font-semibold">{item.severity}</td>
                  <td className="px-5 py-3.5 text-center text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                    {item.hitCount || 0}
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {item.status === 'ACTIVE' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#31A24C] dark:bg-[#31A24C]/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#31A24C]" />
                        Đang áp dụng
                      </span>
                    ) : item.status === 'WHITELISTED' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#F0F2F5] text-[#65676B] dark:bg-[#3A3B3C] dark:text-[#B0B3B8]">
                        Danh sách an toàn
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B78103] dark:bg-[#F5C33B]/20 dark:text-[#F5C33B]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F5C33B]" />
                        Chờ phê duyệt
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {item.status === 'PENDING_REVIEW' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleApproveClick(item.id, true)}
                          disabled={approvingId === item.id}
                          title="Từ chối: đưa vào danh sách an toàn, AI không học lại từ này"
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#FA383E] bg-[#FEE2E2] hover:bg-[#FECACA] dark:bg-[#FA383E]/15 dark:hover:bg-[#FA383E]/25 disabled:opacity-50 rounded-xl transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Từ chối
                        </button>
                        <button
                          onClick={() => handleApproveClick(item.id)}
                          disabled={approvingId === item.id}
                          className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#31A24C] hover:bg-[#28833C] disabled:opacity-50 rounded-xl transition-colors shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Phê duyệt
                        </button>
                      </div>
                    ) : item.status === 'ACTIVE' && item.isAutoLearned ? (
                      <button
                        onClick={() => handleApproveClick(item.id, true)}
                        disabled={approvingId === item.id}
                        title="Thu hồi: đưa vào danh sách an toàn, từ này không còn bị chặn"
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#FA383E] bg-[#FEE2E2] hover:bg-[#FECACA] dark:bg-[#FA383E]/15 dark:hover:bg-[#FA383E]/25 disabled:opacity-50 rounded-xl transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        Thu hồi
                      </button>
                    ) : item.status === 'WHITELISTED' ? (
                      <button
                        onClick={() => handleApproveClick(item.id)}
                        disabled={approvingId === item.id}
                        title="Duyệt lại: áp dụng từ này vào bộ lọc"
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#31A24C] hover:bg-[#28833C] disabled:opacity-50 rounded-xl transition-colors shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Duyệt lại
                      </button>
                    ) : (
                      <span className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Đã chuẩn hóa</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-4 border-t border-[#E4E6EB] dark:border-[#393A3B]">
          <Pagination
            currentPage={currentPage + 1}
            totalItems={totalElements}
            pageSize={15}
            onPageChange={(p) => onPageChange(p - 1)}
          />
        </div>
      )}
    </div>
  )
}
export default AiKeywordsManager
