import api from './api'
import { Group, GroupMemberItem, GroupPostsPage } from '../types/group'

export const groupService = {
  getAllGroups: async (): Promise<Group[]> => {
    const response = await api.get('/api/v1/admin/groups')
    const rawData = response.data
    const groupsList: any[] = Array.isArray(rawData)
      ? rawData
      : rawData?.data && Array.isArray(rawData.data)
      ? rawData.data
      : []

    return groupsList.map((g) => ({
      id: String(g.id || g.groupId),
      name: g.name || 'Hội nhóm',
      description: g.description || '',
      avatarUrl: g.avatarUrl,
      coverUrl: g.coverUrl,
      privacy: g.privacy || 'PUBLIC',
      owner: g.owner
        ? { ...g.owner, username: g.owner.username || '' }
        : { id: g.creatorId || 'unknown', username: '', fullName: '' },
      membersCount: g.membersCount ?? g.memberCount ?? 0,
      postsCount: g.postsCount ?? 0,
      createdAt: g.createdAt || '',
      updatedAt: g.updatedAt,
    }))
  },

  getMembers: async (groupId: string): Promise<GroupMemberItem[]> => {
    const response = await api.get(`/api/v1/admin/groups/${groupId}/members`)
    const raw = response.data
    const list: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : []
    return list.map((m) => ({
      id: String(m.id),
      fullName: m.fullName || 'Người dùng',
      avatarUrl: m.avatarUrl || undefined,
      role: m.role || 'MEMBER',
      status: m.status || 'APPROVED',
      joinedAt: m.joinedAt || undefined,
    }))
  },

  getPosts: async (groupId: string, page = 0, size = 10): Promise<GroupPostsPage> => {
    const response = await api.get(`/api/v1/admin/groups/${groupId}/posts`, { params: { page, size } })
    const raw = response.data?.items ? response.data : response.data?.data || {}
    return {
      items: (raw.items || []).map((p: any) => ({
        id: String(p.id),
        content: p.content || '',
        status: p.status || 'PUBLISHED',
        createdAt: p.createdAt || undefined,
        likeCount: p.likeCount ?? 0,
        commentCount: p.commentCount ?? 0,
        shareCount: p.shareCount ?? 0,
        author: {
          id: String(p.author?.id ?? p.authorId ?? ''),
          fullName: p.author?.fullName || 'Người dùng',
          avatarUrl: p.author?.avatarUrl || undefined,
        },
      })),
      total: raw.total ?? 0,
      page: raw.page ?? page,
      size: raw.size ?? size,
    }
  },

  deleteGroup: async (groupId: string): Promise<void> => {
    await api.delete(`/api/v1/admin/groups/${groupId}`)
  },
}
