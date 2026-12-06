import React, { useEffect, useMemo, useState } from 'react'
import { Check, X, Heart, MessageCircle, Share2, Inbox, Search } from 'lucide-react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Avatar from '../common/Avatar'
import Badge from '../common/Badge'
import Pagination from '../common/Pagination'
import { PostAppeal } from '../../services/appealService'
import { ensureProfiles, userProfileCache } from '../../services/userService'

interface Props {
  appeals: PostAppeal[]
  isLoading: boolean
  isReviewing: boolean
  onReview: (appeal: PostAppeal, approved: boolean, note: string) => Promise<void>
}

const PAGE_SIZE = 5

const ACTION_LABEL: Record<string, string> = {
  HIDE_POST: 'Bài bị ẩn',
  DELETE_POST: 'Bài bị gỡ',
}

export const PostAppealsPanel: React.FC<Props> = ({ appeals, isLoading, isReviewing, onReview }) => {
  const [decision, setDecision] = useState<{ appeal: PostAppeal; approved: boolean } | null>(null)
  const [note, setNote] = useState('')
  const [, setProfilesVersion] = useState(0)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (appeals.length === 0) return
    ensureProfiles(appeals.map((a) => a.authorId)).then(() => setProfilesVersion((v) => v + 1))
  }, [appeals])

  const authorOf = (id: string) => userProfileCache[id]

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return appeals.filter((a) => {
      if (actionFilter && a.action !== actionFilter) return false
      if (!q) return true
      return [a.content, a.appealMessage, a.reason, a.postId, a.authorId, userProfileCache[a.authorId]?.fullName].some((v) =>
        (v || '').toLowerCase().includes(q)
      )
    })
  }, [appeals, search, actionFilter])

  // Lọc hoặc duyệt xong làm số trang giảm thì lùi về trang cuối còn lại
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const filterActive = search.trim() !== '' || actionFilter !== ''
  const selectCls =
    'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] px-3.5 py-2.5 rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] outline-none focus:border-[#0866FF] transition-all cursor-pointer'

  const close = () => {
    setDecision(null)
    setNote('')
  }

  const confirm = async () => {
    if (!decision) return
    await onReview(decision.appeal, decision.approved, note)
    close()
  }

  if (isLoading && appeals.length === 0) {
    return <div className="h-40 rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] animate-pulse" />
  }

  if (appeals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-16 rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] text-[#65676B] dark:text-[#B0B3B8]">
        <Inbox className="w-8 h-8 opacity-60" />
        <p className="text-sm font-semibold">Không có kháng nghị nào đang chờ</p>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-[#242526] p-4 rounded-2xl border border-[#E4E6EB] dark:border-[#393A3B] shadow-xs mb-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Tìm theo tác giả, nội dung, lý do hoặc ID bài..."
            className="w-full bg-[#F0F2F5] dark:bg-[#3A3B3C] text-xs text-[#050505] dark:text-[#E4E6EB] pl-10 pr-3 py-2.5 rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] outline-none focus:border-[#0866FF]"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value)
            setPage(1)
          }}
          className={selectCls}
        >
          <option value="">Mọi quyết định</option>
          <option value="HIDE_POST">Bài bị ẩn</option>
          <option value="DELETE_POST">Bài bị gỡ</option>
        </select>
        {filterActive && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setActionFilter('')
              setPage(1)
            }}
            className="px-3 py-2.5 rounded-xl text-xs font-semibold text-[#fa383e] bg-[#ffebe8] dark:bg-[#fa383e]/15 hover:bg-[#ffd9d4] transition-all cursor-pointer"
          >
            Xóa lọc
          </button>
        )}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-sm text-[#65676B] dark:text-[#B0B3B8] rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B]">
          Không có kháng nghị nào khớp bộ lọc.
        </div>
      )}

      <div className="space-y-3">
        {pageItems.map((a) => {
          const author = authorOf(a.authorId)
          return (
            <article
              key={a.postId}
              className="rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] p-5 shadow-xs space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar src={author?.avatarUrl} name={author?.fullName || 'Người dùng'} size="sm" shape="circle" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">{author?.fullName || 'Người dùng'}</p>
                    <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                      {a.createdAt ? `Đăng ${new Date(a.createdAt).toLocaleString('vi-VN')}` : ''}
                    </p>
                  </div>
                </div>
                <Badge variant="warning" size="sm">
                  {ACTION_LABEL[a.action] || a.action}
                </Badge>
              </div>

              <p className="text-sm text-[#050505] dark:text-[#E4E6EB] whitespace-pre-wrap break-words border-l-2 border-[#E4E6EB] dark:border-[#4E4F50] pl-3">
                {a.content || '(Bài viết không có chữ)'}
              </p>

              <div className="flex items-center gap-4 text-xs text-[#65676B] dark:text-[#B0B3B8]">
                <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {a.likeCount ?? 0}</span>
                <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {a.commentCount ?? 0}</span>
                <span className="flex items-center gap-1"><Share2 className="w-3.5 h-3.5" /> {a.shareCount ?? 0}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] p-3">
                  <p className="font-semibold text-[#65676B] dark:text-[#B0B3B8] mb-1">Lý do bị xử lý</p>
                  <p className="text-[#050505] dark:text-[#E4E6EB] break-words">{a.reason}</p>
                </div>
                <div className="rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] p-3">
                  <p className="font-semibold text-[#65676B] dark:text-[#B0B3B8] mb-1">Lý do kháng nghị của tác giả</p>
                  <p className="text-[#050505] dark:text-[#E4E6EB] whitespace-pre-wrap break-words">{a.appealMessage}</p>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setDecision({ appeal: a, approved: false })}>
                  <X className="w-3.5 h-3.5 mr-1" /> Bác bỏ
                </Button>
                <Button variant="primary" size="sm" onClick={() => setDecision({ appeal: a, approved: true })}>
                  <Check className="w-3.5 h-3.5 mr-1" /> Chấp nhận & khôi phục
                </Button>
              </div>
            </article>
          )
        })}
      </div>

      <Pagination currentPage={currentPage} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />

      <Modal
        isOpen={!!decision}
        onClose={isReviewing ? () => undefined : close}
        title={decision?.approved ? 'Chấp nhận kháng nghị' : 'Bác bỏ kháng nghị'}
        description={decision?.approved ? 'Bài viết sẽ được khôi phục và tác giả được thông báo.' : 'Giữ nguyên quyết định xử lý, tác giả được thông báo.'}
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={close} disabled={isReviewing}>
              Hủy
            </Button>
            <Button variant={decision?.approved ? 'primary' : 'danger'} size="sm" onClick={confirm} isLoading={isReviewing}>
              {decision?.approved ? 'Chấp nhận & khôi phục' : 'Bác bỏ'}
            </Button>
          </>
        }
      >
        <label className="block text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] mb-1.5">Phản hồi cho tác giả (không bắt buộc)</label>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Giải thích ngắn gọn quyết định của bạn..."
          className="w-full bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 text-xs text-[#050505] dark:text-[#E4E6EB] p-2.5 rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] outline-none focus:border-[#0866FF] resize-none"
        />
      </Modal>
    </>
  )
}

export default PostAppealsPanel
