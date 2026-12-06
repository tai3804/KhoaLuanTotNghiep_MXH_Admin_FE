import React, { useEffect, useState } from 'react'
import { Users, FileText, Heart, MessageCircle, Share2, Crown, Shield, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import { Group, GroupMemberItem, GroupPostItem, GroupPostsPage } from '../../types/group'
import { groupService } from '../../services/groupService'
import { userService } from '../../services/userService'
import { reportService } from '../../services/reportService'
import { useAppDispatch, useAppSelector } from '../../store'
import { setUsers } from '../../store/slices/userSlice'
import { addToast } from '../../store/slices/toastSlice'
import { User } from '../../types/user'
import { Post } from '../../types/post'
import UserDetailModal from '../users/UserDetailModal'
import PostPreviewModal from '../posts/PostPreviewModal'
import Modal from '../common/Modal'
import Avatar from '../common/Avatar'
import Badge from '../common/Badge'
import Button from '../common/Button'

interface GroupDetailModalProps {
  group: Group | null
  onClose: () => void
}

type Tab = 'members' | 'posts'

const PAGE_SIZE = 10

const ROLE_LABEL: Record<GroupMemberItem['role'], string> = {
  ADMIN: 'Quản trị viên',
  MODERATOR: 'Người kiểm duyệt',
  MEMBER: 'Thành viên',
}

const POST_STATUS_LABEL: Record<string, string> = {
  PUBLISHED: 'Đã đăng',
  PENDING_APPROVAL: 'Chờ duyệt',
  HIDDEN: 'Đã ẩn',
  REJECTED: 'Bị từ chối',
}

const formatDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '')

export const GroupDetailModal: React.FC<GroupDetailModalProps> = ({ group, onClose }) => {
  const dispatch = useAppDispatch()
  const allUsers = useAppSelector((state) => state.user.users)
  const [tab, setTab] = useState<Tab>('members')
  const [viewUser, setViewUser] = useState<User | null>(null)
  const [viewPost, setViewPost] = useState<Post | null>(null)
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null)
  const [members, setMembers] = useState<GroupMemberItem[]>([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersError, setMembersError] = useState(false)
  const [posts, setPosts] = useState<GroupPostsPage | null>(null)
  const [postPage, setPostPage] = useState(0)
  const [memberPage, setMemberPage] = useState(0)
  const [postsLoading, setPostsLoading] = useState(false)
  const [postsError, setPostsError] = useState(false)

  const groupId = group?.id

  // Mở nhóm khác thì đặt lại về tab thành viên và xóa dữ liệu của nhóm trước
  useEffect(() => {
    setTab('members')
    setMembers([])
    setPosts(null)
    setPostPage(0)
    setMemberPage(0)
    setMembersError(false)
    setPostsError(false)
  }, [groupId])

  useEffect(() => {
    if (!groupId) return
    let cancelled = false
    setMembersLoading(true)
    setMembersError(false)
    groupService
      .getMembers(groupId)
      .then((data) => !cancelled && setMembers(data))
      .catch(() => !cancelled && setMembersError(true))
      .finally(() => !cancelled && setMembersLoading(false))
    return () => {
      cancelled = true
    }
  }, [groupId])

  // Chỉ tải bài viết khi mở tab, và tải lại khi đổi trang
  useEffect(() => {
    if (!groupId || tab !== 'posts') return
    let cancelled = false
    setPostsLoading(true)
    setPostsError(false)
    groupService
      .getPosts(groupId, postPage, PAGE_SIZE)
      .then((data) => !cancelled && setPosts(data))
      .catch(() => !cancelled && setPostsError(true))
      .finally(() => !cancelled && setPostsLoading(false))
    return () => {
      cancelled = true
    }
  }, [groupId, tab, postPage])

  // Xem thành viên: dùng danh sách người dùng đã có trong store, chưa có thì tải một lần
  const handleViewMember = async (memberId: string) => {
    setLoadingUserId(memberId)
    try {
      let users = allUsers
      if (users.length === 0) {
        users = await userService.getAllUsers()
        dispatch(setUsers({ users }))
      }
      const found = users.find((u) => String(u.id) === String(memberId))
      if (found) setViewUser(found)
      else dispatch(addToast({ type: 'error', title: 'Không tìm thấy', message: 'Không tìm thấy hồ sơ người dùng này.' }))
    } catch {
      dispatch(addToast({ type: 'error', title: 'Lỗi', message: 'Không tải được hồ sơ người dùng.' }))
    } finally {
      setLoadingUserId(null)
    }
  }

  // Xem bài viết: mở ngay bằng dữ liệu đã có, rồi bổ sung ảnh/video khi tải xong
  const handleViewPost = (p: GroupPostItem) => {
    const base: Post = {
      id: p.id,
      author: { id: p.author.id, username: 'user', fullName: p.author.fullName, avatarUrl: p.author.avatarUrl },
      content: p.content,
      mediaUrls: [],
      privacy: 'PUBLIC',
      likesCount: p.likeCount,
      commentsCount: p.commentCount,
      sharesCount: p.shareCount,
      status: p.status === 'HIDDEN' ? 'HIDDEN' : 'ACTIVE',
      createdAt: p.createdAt || new Date().toISOString(),
    }
    setViewPost(base)
    reportService
      .getTargetDetail('POST', p.id)
      .then((d) => {
        if (!d) return
        setViewPost((cur) =>
          cur && cur.id === p.id ? { ...cur, mediaUrls: d.mediaUrls || [], privacy: d.privacy || cur.privacy } : cur
        )
      })
      .catch(() => undefined)
  }

  if (!group) return null

  const tabClass = (active: boolean) =>
    `flex items-center gap-1.5 px-3 py-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
      active
        ? 'border-[#0866FF] text-[#0866FF]'
        : 'border-transparent text-[#65676B] dark:text-[#B0B3B8] hover:text-[#050505] dark:hover:text-[#E4E6EB]'
    }`

  return (
    <>
    <Modal
      isOpen
      onClose={onClose}
      title={group.name}
      description={`Trưởng nhóm: ${group.owner?.fullName || 'Chưa rõ'} · ${group.membersCount.toLocaleString()} thành viên`}
      maxWidth="2xl"
    >
      <div className="flex gap-1 border-b border-[#E4E6EB] dark:border-[#393A3B] -mt-2 mb-4">
        <button type="button" className={tabClass(tab === 'members')} onClick={() => setTab('members')}>
          <Users className="w-4 h-4" /> Thành viên
        </button>
        <button type="button" className={tabClass(tab === 'posts')} onClick={() => setTab('posts')}>
          <FileText className="w-4 h-4" /> Bài viết
          {group.postsCount !== undefined && <span className="text-xs opacity-70">({group.postsCount})</span>}
        </button>
      </div>

      {/* Vùng nội dung cao cố định: đổi tab hay đổi trang không làm cửa sổ co giãn */}
      <div key={`${tab}-${tab === 'members' ? memberPage : postPage}`} className="h-[50vh] overflow-y-auto pr-1">
      {tab === 'members' && (
        <div className="space-y-1">
          {membersLoading && <p className="text-sm text-[#65676B] py-6 text-center">Đang tải thành viên...</p>}
          {membersError && <p className="text-sm text-[#fa383e] py-6 text-center">Không tải được danh sách thành viên.</p>}
          {!membersLoading && !membersError && members.length === 0 && (
            <p className="text-sm text-[#65676B] py-6 text-center">Nhóm chưa có thành viên.</p>
          )}
          {members.slice(memberPage * PAGE_SIZE, (memberPage + 1) * PAGE_SIZE).map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C]/60"
            >
              <Avatar src={m.avatarUrl} name={m.fullName} size="md" shape="circle" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{m.fullName}</p>
                {m.joinedAt && (
                  <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Tham gia {formatDate(m.joinedAt)}</p>
                )}
              </div>
              {m.status === 'PENDING' && <Badge variant="warning" size="sm">Chờ duyệt</Badge>}
              {m.status === 'BANNED' && <Badge variant="danger" size="sm">Bị cấm</Badge>}
              {m.role === 'ADMIN' && (
                <Badge variant="primary" size="sm">
                  <Crown className="w-3 h-3 mr-1" />
                  {ROLE_LABEL.ADMIN}
                </Badge>
              )}
              {m.role === 'MODERATOR' && (
                <Badge variant="info" size="sm">
                  <Shield className="w-3 h-3 mr-1" />
                  {ROLE_LABEL.MODERATOR}
                </Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleViewMember(m.id)}
                isLoading={loadingUserId === m.id}
                title="Xem hồ sơ thành viên"
                aria-label="Xem hồ sơ thành viên"
              >
                <Eye className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {tab === 'posts' && (
        <div className="space-y-3">
          {postsLoading && !posts && <p className="text-sm text-[#65676B] py-6 text-center">Đang tải bài viết...</p>}
          {postsError && <p className="text-sm text-[#fa383e] py-6 text-center">Không tải được bài viết của nhóm.</p>}
          {!postsLoading && !postsError && posts && posts.items.length === 0 && (
            <p className="text-sm text-[#65676B] py-6 text-center">Nhóm chưa có bài viết.</p>
          )}
          {posts?.items.map((p) => (
              <div
                key={p.id}
                className={`p-3 rounded-xl border border-[#E4E6EB] dark:border-[#393A3B] bg-white dark:bg-[#242526] transition-opacity ${postsLoading ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Avatar src={p.author.avatarUrl} name={p.author.fullName} size="sm" shape="circle" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{p.author.fullName}</p>
                    <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">{formatDate(p.createdAt)}</p>
                  </div>
                  {p.status !== 'PUBLISHED' && (
                    <Badge variant="warning" size="sm">{POST_STATUS_LABEL[p.status] || p.status}</Badge>
                  )}
                  <Button variant="outline" size="sm" onClick={() => handleViewPost(p)} title="Xem bài viết" aria-label="Xem bài viết">
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm whitespace-pre-wrap break-words">{p.content || '(Bài viết không có chữ)'}</p>
                <div className="flex items-center gap-4 mt-2 text-xs text-[#65676B] dark:text-[#B0B3B8]">
                  <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {p.likeCount}</span>
                  <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {p.commentCount}</span>
                  <span className="flex items-center gap-1"><Share2 className="w-3.5 h-3.5" /> {p.shareCount}</span>
                </div>
              </div>
            ))}
        </div>
      )}
      </div>

      {/* Chân trang cố định: luôn chiếm chỗ để đổi tab không làm cửa sổ nhảy */}
      {(() => {
        const isMembers = tab === 'members'
        const total = isMembers ? members.length : posts?.total ?? 0
        const page = isMembers ? memberPage : postPage
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
        const from = total === 0 ? 0 : page * PAGE_SIZE + 1
        const to = Math.min(total, (page + 1) * PAGE_SIZE)
        const go = (next: number) => (isMembers ? setMemberPage(next) : setPostPage(next))
        const btn =
          'p-1.5 rounded-lg border border-[#E4E6EB] dark:border-[#393A3B] text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] disabled:opacity-40 disabled:pointer-events-none cursor-pointer'
        return (
          <div className="flex items-center justify-between h-11 mt-2 pt-2 border-t border-[#E4E6EB] dark:border-[#393A3B]">
            <span className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              {total === 0 ? 'Chưa có dữ liệu' : `${from}–${to} / ${total}`}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" className={btn} disabled={page === 0 || (!isMembers && postsLoading)} onClick={() => go(page - 1)} aria-label="Trang trước">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] min-w-[44px] text-center">
                {page + 1}/{pages}
              </span>
              <button type="button" className={btn} disabled={page + 1 >= pages || (!isMembers && postsLoading)} onClick={() => go(page + 1)} aria-label="Trang sau">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )
      })()}
    </Modal>
    <UserDetailModal user={viewUser} isOpen={!!viewUser} onClose={() => setViewUser(null)} />
    <PostPreviewModal post={viewPost} isOpen={!!viewPost} onClose={() => setViewPost(null)} />
    </>
  )
}

export default GroupDetailModal
