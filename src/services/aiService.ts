import api from './api'
import {
  AiModerationLog,
  AiStats,
  SensitiveKeyword,
  GeminiModerationResult,
} from '../types/ai'

export const aiService = {
  getStats: async (): Promise<AiStats> => {
    const res = await api.get('/api/v1/ai/moderation/stats')
    const raw = res.data?.data || res.data || {}
    return {
      totalEvaluations: Number(raw.totalEvaluations || 0),
      totalFlagged: Number(raw.totalFlagged || 0),
      totalKeywords: Number(raw.totalKeywords || 0),
      autoLearnedKeywords: Number(raw.autoLearnedKeywords || 0),
    }
  },

  getLogs: async (
    page = 0,
    size = 20,
    filter: { action?: string; severity?: string; targetType?: string; q?: string } = {}
  ): Promise<{ content: AiModerationLog[]; totalElements: number; totalPages: number }> => {
    const res = await api.get('/api/v1/ai/moderation/logs', {
      params: { page, size, ...filter },
    })
    const payload = res.data
    const content: AiModerationLog[] = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.content)
      ? payload.content
      : []

    return {
      content,
      totalElements: Number(payload?.totalElements || content.length),
      totalPages: Number(payload?.totalPages || 1),
    }
  },

  getKeywords: async (params?: {
    keyword?: string
    category?: string
    status?: string
    page?: number
    size?: number
  }): Promise<{ content: SensitiveKeyword[]; totalElements: number; totalPages: number }> => {
    const res = await api.get('/api/v1/ai/keywords', { params })
    const payload = res.data
    const content: SensitiveKeyword[] = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.content)
      ? payload.content
      : []

    return {
      content,
      totalElements: Number(payload?.totalElements || content.length),
      totalPages: Number(payload?.totalPages || 1),
    }
  },

  approveKeyword: async (id: string): Promise<void> => {
    await api.post(`/api/v1/ai/keywords/${id}/approve`)
  },

  /**
   * Hoàn tác quyết định ẩn/gỡ bài của AI: khôi phục bài (báo cáo liên quan quay về "Chờ xử lý" để admin quyết định lại)
   * rồi ghi nhận vào nhật ký AI.
   */
  undoAiAction: async (log: AiModerationLog): Promise<void> => {
    const body = { action: 'RESTORE_POST', reason: 'ADMIN_OVERRIDE_AI', note: 'Quản trị viên hoàn tác quyết định của AI' }
    if (log.reportId) {
      await api.post(`/api/v1/moderation/reports/${log.reportId}/process`, body)
    } else {
      await api.post(`/api/v1/moderation/posts/${log.targetId}/delete`, body)
    }
    await api.post(`/api/v1/ai/moderation/logs/${log.id}/override`)
  },

  /** Từ chối: đưa vào danh sách an toàn để AI không học lại từ này nữa */
  rejectKeyword: async (id: string): Promise<void> => {
    await api.post(`/api/v1/ai/keywords/${id}/whitelist`)
  },

  addKeyword: async (data: { keyword: string; category?: string; severity?: string }): Promise<void> => {
    await api.post('/api/v1/ai/keywords', data)
  },

  evaluateContent: async (content: string): Promise<GeminiModerationResult> => {
    const res = await api.post('/api/v1/ai/moderation/evaluate', { content })
    return res.data?.data || res.data
  },
}
