import React, { useEffect, useState } from 'react'
import { Flame, Layers, Users, ChevronDown, ChevronUp, Trash2, AlertTriangle } from 'lucide-react'
import { useAppDispatch } from '../../store'
import { addToast } from '../../store/slices/toastSlice'
import { postService } from '../../services/postService'
import { ensureProfiles, userProfileCache } from '../../services/userService'
import { TrendingTopic, TrendingTopicsReport, TopicPost } from '../../types/analytics'
import ConfirmDialog from '../common/ConfirmDialog'
import Button from '../common/Button'

interface TrendingTopicsProps {
  report: TrendingTopicsReport | null
  days: number
  onDaysChange: (days: number) => void
  isLoading?: boolean
  /** Gọi sau khi xóa bài để trang tải lại số liệu */
  onChanged: () => void
}

/**
 * Nhiều bài gần như giống hệt nhau (độ cô đặc rất cao) do ít tác giả đăng dồn trong thời gian ngắn là dấu hiệu spam hoặc
 * quấy rối; quản trị viên cần thấy ngay để xử lý, nên được đánh dấu riêng.
 */
export const isSuspiciousTopic = (t: TrendingTopic) => t.posts >= 3 && t.cohesion >= 0.95 && t.authors <= 3

export const TrendingTopics: React.FC<TrendingTopicsProps> = ({ report, days, onDaysChange, isLoading = false, onChanged }) => {
  const dispatch = useAppDispatch()
  const [expanded, setExpanded] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TopicPost | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [, setProfilesVersion] = useState(0)

  // Chỉ nạp tên tác giả của chủ đề đang mở
  useEffect(() => {
    if (expanded === null || !report) return
    const topic = report.topics.find((t) => t.id === expanded)
    if (!topic) return
    ensureProfiles(topic.members.map((m) => m.authorId)).then(() => setProfilesVersion((v) => v + 1))
  }, [expanded, report])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await postService.deletePost(deleteTarget.id)
      dispatch(addToast({ type: 'success', title: 'Đã xóa bài viết', message: 'Bài viết đã được gỡ khỏi hệ thống.' }))
      onChanged()
    } catch {
      dispatch(addToast({ type: 'error', title: 'Thất bại', message: 'Không thể xóa bài viết này.' }))
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  const authorName = (id: string) => userProfileCache[id]?.fullName || 'Người dùng'

  return (
    <div className="bg-white dark:bg-[#242526] rounded-2xl border border-[#E4E6EB] dark:border-[#393A3B] p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1877F2]" />
            <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">Chủ đề đang nổi trong cộng đồng</h3>
          </div>
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-1">
            Hệ thống gom các bài có nội dung gần nhau (theo ngữ nghĩa, không chỉ hashtag) và so với kỳ trước để phát hiện chủ đề
            bùng nổ, nội dung lặp lại hoặc dấu hiệu spam, quấy rối cần kiểm duyệt.
          </p>
        </div>
        <select
          value={days}
          onChange={(e) => onDaysChange(Number(e.target.value))}
          className="text-sm rounded-lg border border-[#CED0D4] dark:border-[#393A3B] bg-white dark:bg-[#3A3B3C] px-2 py-1 text-[#050505] dark:text-[#E4E6EB]"
        >
          <option value={3}>3 ngày</option>
          <option value={7}>7 ngày</option>
          <option value={14}>14 ngày</option>
          <option value={30}>30 ngày</option>
        </select>
      </div>

      {isLoading && !report ? (
        <div className="h-32 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 animate-pulse" />
      ) : !report || report.topics.length === 0 ? (
        <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">
          Chưa đủ bài viết có vector ngữ nghĩa trong {days} ngày gần đây để gom cụm chủ đề.
        </p>
      ) : (
        <>
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
            {report.totalPosts} bài · {report.k} chủ đề · silhouette {report.silhouette.toFixed(2)} (càng gần 1 thì các chủ đề càng tách bạch)
          </p>
          <ul className="space-y-3">
            {report.topics.map((t) => {
              const suspicious = isSuspiciousTopic(t)
              const open = expanded === t.id
              return (
                <li
                  key={t.id}
                  className={`rounded-xl border p-4 flex flex-col gap-2 ${
                    suspicious
                      ? 'border-[#fa383e]/40 bg-[#fff5f5] dark:bg-[#fa383e]/10'
                      : 'border-[#E4E6EB] dark:border-[#393A3B]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {t.trending && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] text-[#D9480F] px-2 py-0.5 text-xs font-bold">
                        <Flame className="w-3.5 h-3.5" /> Bùng nổ
                      </span>
                    )}
                    {suspicious && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ffebe8] text-[#fa383e] px-2 py-0.5 text-xs font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" /> Nghi spam / nội dung lặp
                      </span>
                    )}
                    <span className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                      {t.hashtags.length > 0 ? t.hashtags.join(' ') : `Chủ đề ${t.id + 1}`}
                    </span>
                  </div>
                  <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] line-clamp-2">“{t.representativeSnippet}”</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#65676B] dark:text-[#B0B3B8]">
                    <span>
                      {t.posts} bài (trước đó {t.previousPosts})
                    </span>
                    <span>
                      {t.growthPercent >= 0 ? '+' : ''}
                      {t.growthPercent}%
                    </span>
                    <span>điểm bùng nổ {t.burstScore}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {t.authors} tác giả
                    </span>
                    <span>tương tác {t.engagement}</span>
                    <span>độ cô đặc {t.cohesion.toFixed(2)}</span>
                  </div>

                  {t.members.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpanded(open ? null : t.id)}
                      className="self-start inline-flex items-center gap-1 text-xs font-semibold text-[#0866FF] hover:underline cursor-pointer"
                    >
                      {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {open ? 'Ẩn danh sách bài' : `Xem ${t.members.length}${t.members.length < t.posts ? `/${t.posts}` : ''} bài và xử lý`}
                    </button>
                  )}

                  {open && (
                    <ul className="mt-1 divide-y divide-[#E4E6EB] dark:divide-[#393A3B] rounded-lg border border-[#E4E6EB] dark:border-[#393A3B] bg-white dark:bg-[#242526]">
                      {t.members.map((m) => (
                        <li key={m.id} className="flex items-start gap-3 p-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
                              {authorName(m.authorId)}
                              {m.createdAt && (
                                <span className="ml-2 font-normal text-[#65676B] dark:text-[#B0B3B8]">
                                  {new Date(m.createdAt).toLocaleString('vi-VN')}
                                </span>
                              )}
                            </p>
                            <p className="text-sm text-[#050505] dark:text-[#E4E6EB] mt-0.5 break-words">{m.snippet || '(Không có chữ)'}</p>
                          </div>
                          <Button variant="danger" size="sm" onClick={() => setDeleteTarget(m)} title="Xóa bài viết" aria-label="Xóa bài viết">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Xóa bài viết"
        message={`Bạn có chắc chắn muốn xóa bài viết của ${deleteTarget ? authorName(deleteTarget.authorId) : ''}? Bài sẽ bị gỡ khỏi bảng tin và kết quả tìm kiếm.`}
        confirmText="Xóa bài"
        isDangerous
        isLoading={deleting}
      />
    </div>
  )
}

export default TrendingTopics
