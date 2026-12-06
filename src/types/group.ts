export interface GroupOwner {
  id: string
  username: string
  fullName: string
  avatarUrl?: string
}

export interface GroupMemberItem {
  id: string
  fullName: string
  avatarUrl?: string
  role: 'ADMIN' | 'MODERATOR' | 'MEMBER'
  status: 'APPROVED' | 'PENDING' | 'BANNED'
  joinedAt?: string
}

export interface GroupPostItem {
  id: string
  content: string
  status: string
  createdAt?: string
  likeCount: number
  commentCount: number
  shareCount: number
  author: { id: string; fullName: string; avatarUrl?: string }
}

export interface GroupPostsPage {
  items: GroupPostItem[]
  total: number
  page: number
  size: number
}

export interface Group {
  id: string
  name: string
  description?: string
  avatarUrl?: string
  coverUrl?: string
  privacy: 'PUBLIC' | 'PRIVATE'
  owner: GroupOwner
  membersCount: number
  postsCount?: number
  isArchived?: boolean
  createdAt: string
  updatedAt?: string
}
