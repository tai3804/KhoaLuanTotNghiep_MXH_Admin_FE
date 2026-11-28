import api from './api'
import { User } from '../types/user'

export interface CachedUserProfile {
  userId: string
  fullName: string
  username: string
  avatarUrl?: string
}

export const userProfileCache: Record<string, CachedUserProfile> = {}
const userProfilePendingMap = new Map<string, Promise<CachedUserProfile | null>>()

export const formatVietnameseName = (u: any): string => {
  if (!u) return 'Người dùng'
  const lastName = (u.lastName || '').trim()
  const middleName = (u.middleName || '').trim()
  const firstName = (u.firstName || '').trim()

  if (lastName && firstName) {
    return [lastName, middleName, firstName].filter(Boolean).join(' ')
  }
  if (firstName || lastName) {
    return [lastName, middleName, firstName].filter(Boolean).join(' ')
  }
  if (u.fullName && u.fullName !== 'Người dùng' && u.fullName !== 'Thành viên') {
    return u.fullName.trim()
  }
  return u.username || u.email?.split('@')[0] || 'Người dùng'
}

/** Người dùng không còn tồn tại (đã xoá): ghi nhớ để không gọi lại và không sinh 404 lặp lại */
const missingProfiles = new Set<string>()

export const fetchUserProfile = async (userId: string): Promise<CachedUserProfile | null> => {
  if (!userId || userId === 'unknown' || userId === 'null' || userId === 'undefined') return null

  if (userProfileCache[userId]) {
    return userProfileCache[userId]
  }
  if (missingProfiles.has(userId)) return null

  if (userProfilePendingMap.has(userId)) {
    return userProfilePendingMap.get(userId)!
  }

  const promise = (async () => {
    try {
      const res = await api.get(`/api/v1/users/profile/${userId}`)
      const raw = res.data?.data || res.data
      if (raw) {
        const fullName = formatVietnameseName(raw)
        const username = raw.username || raw.email?.split('@')[0] || 'user'
        const avatarUrl = raw.avatarUrl || raw.avatar || undefined
        const profile: CachedUserProfile = {
          userId,
          fullName,
          username,
          avatarUrl,
        }
        userProfileCache[userId] = profile
        return profile
      }
    } catch (err: any) {
      if (err?.response?.status === 404) missingProfiles.add(userId)
    } finally {
      userProfilePendingMap.delete(userId)
    }
    return null
  })()

  userProfilePendingMap.set(userId, promise)
  return promise
}

/**
 * Bảo đảm có sẵn hồ sơ (tên, ảnh) của các người dùng cần hiển thị, KHÔNG gọi /users/profile/{id} cho từng người (N+1):
 * thiếu hồ sơ nào thì tải danh bạ người dùng của trang quản trị MỘT lần (dùng chung giữa các lời gọi đồng thời, làm mới sau 60
 * giây) — danh bạ nạp sẵn bộ nhớ đệm hồ sơ. Người vẫn không có trong danh bạ là tài khoản đã xoá: ghi nhớ, không hỏi lại.
 * Danh bạ lỗi thì mới quay về tải từng hồ sơ.
 */
let directoryPromise: Promise<boolean> | null = null
let directoryLoadedAt = 0
const DIRECTORY_TTL_MS = 60_000

const loadDirectory = (): Promise<boolean> => {
  if (directoryPromise && Date.now() - directoryLoadedAt < DIRECTORY_TTL_MS) return directoryPromise
  directoryLoadedAt = Date.now()
  directoryPromise = userService
    .getAllUsers()
    .then(() => true)
    .catch(() => {
      directoryPromise = null
      return false
    })
  return directoryPromise
}

export const ensureProfiles = async (ids: string[]): Promise<void> => {
  const need = Array.from(new Set(ids)).filter(
    (id) => id && id !== 'unknown' && id !== 'anon' && !userProfileCache[id] && !missingProfiles.has(id)
  )
  if (need.length === 0) return
  const loaded = await loadDirectory()
  const still = need.filter((id) => !userProfileCache[id])
  if (loaded) {
    still.forEach((id) => missingProfiles.add(id))
  } else {
    await Promise.allSettled(still.map((id) => fetchUserProfile(id)))
  }
}

export const userService = {
  formatVietnameseName,
  fetchUserProfile,
  ensureProfiles,
  getAllUsers: async (): Promise<User[]> => {
    const response = await api.get('/api/v1/admin/users')
    const rawData = response.data
    const usersList: any[] = Array.isArray(rawData)
      ? rawData
      : rawData?.data && Array.isArray(rawData.data)
      ? rawData.data
      : []

    return usersList.map((u) => {
      const fullName = formatVietnameseName(u)
      const isBanned = u.isBanned ?? u.status === 'BANNED'
      const id = String(u.id || u.userId)

      // Warm up user profile cache
      userProfileCache[id] = {
        userId: id,
        fullName,
        username: u.username || u.email?.split('@')[0] || id,
        avatarUrl: u.avatarUrl,
      }

      return {
        id,
        userId: id,
        username: u.username || u.email?.split('@')[0] || id,
        email: u.email || '',
        fullName,
        firstName: u.firstName,
        middleName: u.middleName,
        lastName: u.lastName,
        avatarUrl: u.avatarUrl,
        coverUrl: u.coverUrl,
        bio: u.bio,
        gender: u.gender,
        phoneNumber: u.phoneNumber,
        dateOfBirth: u.dateOfBirth,
        location: u.location,
        website: u.website,
        isOnline: u.isOnline,
        lastActiveAt: u.lastActiveAt,
        role: u.role || 'USER',
        status: isBanned ? 'BANNED' : u.status || 'ACTIVE',
        isBanned,
        banReason: u.banReason,
        bannedAt: u.bannedAt,
        bannedUntil: u.bannedUntil,
        emailVerified: u.emailVerified ?? true,
        createdAt: u.createdAt || new Date().toISOString(),
        updatedAt: u.updatedAt,
        postsCount: u.postsCount ?? 0,
        friendsCount: u.friendsCount ?? u.friendCount ?? 0,
        friendCount: u.friendCount ?? u.friendsCount ?? 0,
        followerCount: u.followerCount ?? 0,
        followingCount: u.followingCount ?? 0,
        reportsCount: u.reportsCount ?? 0,
      } as User
    })
  },

  banUser: async (userId: string, reason?: string): Promise<void> => {
    await api.put(`/api/v1/admin/users/${userId}/ban`, { reason })
  },

  unbanUser: async (userId: string): Promise<void> => {
    await api.put(`/api/v1/admin/users/${userId}/unban`)
  },

  updateRole: async (userId: string, role: string): Promise<void> => {
    await api.put(`/api/v1/admin/users/${userId}/role`, { role })
  },

  resetPassword: async (userId: string, newPassword: string): Promise<void> => {
    await api.put(`/api/v1/admin/users/${userId}/reset-password`, { newPassword })
  },

  revokeSessions: async (userId: string): Promise<void> => {
    await api.put(`/api/v1/admin/users/${userId}/revoke-sessions`)
  },

  sendNotification: async (payload: {
    recipientId?: string
    title: string
    content: string
    type: string
  }): Promise<void> => {
    await api.post('/api/v1/admin/users/notifications/send', payload)
  },

  bulkBanUsers: async (userIds: string[], reason: string): Promise<void> => {
    await Promise.all(userIds.map((id) => api.put(`/api/v1/admin/users/${id}/ban`, { reason })))
  },

  createUser: async (payload: {
    email: string
    password?: string
    username?: string
    firstName?: string
    lastName?: string
    role?: 'ADMIN' | 'MODERATOR' | 'USER'
    gender?: string
  }): Promise<any> => {
    const response = await api.post('/api/v1/admin/users', payload)
    return response.data
  },

  exportUsersCsv: (users: User[]): void => {
    if (!users || users.length === 0) return

    const headers = ['ID', 'Họ Và Tên', 'Username', 'Email', 'Vai Trò', 'Trạng Thái', 'Ngày Tạo']
    const rows = users.map((u) => [
      `"${u.id}"`,
      `"${u.fullName.replace(/"/g, '""')}"`,
      `"${u.username}"`,
      `"${u.email}"`,
      `"${u.role}"`,
      `"${u.isBanned ? 'BANNED' : u.status}"`,
      `"${new Date(u.createdAt).toLocaleDateString('vi-VN')}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `danh_sach_thanh_vien_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  },
}

export default userService
