import api from './api'

export interface PostAppeal {
  postId: string
  authorId: string
  content: string
  createdAt?: string
  updatedAt?: string
  likeCount: number
  commentCount: number
  shareCount: number
  /** HIDE_POST (bị ẩn) hoặc DELETE_POST (bị gỡ) */
  action: string
  reason: string
  appealMessage: string
}

export const appealService = {
  /** Kháng nghị bài viết đang chờ quản trị viên xem xét */
  getPostAppeals: async (): Promise<PostAppeal[]> => {
    const res = await api.get('/api/v1/posts/moderation-appeals')
    const list = res.data?.data ?? res.data
    return Array.isArray(list) ? list : []
  },

  /** Chấp nhận (khôi phục bài) hoặc bác bỏ kháng nghị, kèm phản hồi gửi cho tác giả */
  reviewPostAppeal: async (postId: string, approved: boolean, note?: string): Promise<void> => {
    await api.patch(`/api/v1/posts/${postId}/appeal/review`, { note: note?.trim() || undefined }, { params: { approved } })
  },
}
