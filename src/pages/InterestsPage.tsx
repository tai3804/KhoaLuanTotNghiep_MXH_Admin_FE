import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Loader2, Search } from 'lucide-react'
import Avatar from '../components/common/Avatar'
import { Card } from '../components/interests/ui'
import { userService } from '../services/userService'
import { User } from '../types/user'

let usersCache: { at: number; data: User[] } | null = null
const FRESH_MS = 2 * 60 * 1000

/** /interests — chọn một người dùng để xem sơ đồ phân tích xu hướng của người đó */
export const InterestsPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>(usersCache?.data ?? [])
  const [loading, setLoading] = useState(!usersCache)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    if (usersCache && Date.now() - usersCache.at < FRESH_MS) return
    userService
      .getAllUsers()
      .then((data) => {
        usersCache = { at: Date.now(), data }
        setUsers(data)
      })
      .catch((err: any) => setError(err?.response?.data?.message || err?.message || 'Không tải được danh sách người dùng'))
      .finally(() => setLoading(false))
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? users.filter((u) => [u.fullName, u.username, u.email].some((s) => (s || '').toLowerCase().includes(q)))
      : users
    return [...list].sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'vi'))
  }, [users, query])

  return (
    <div className="max-w-[1000px] mx-auto space-y-4">
      <Card className="space-y-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-[#e4e6eb]">Xu hướng người dùng</h1>
          <p className="text-xs text-gray-500 dark:text-[#b0b3b8] mt-0.5">
            Chọn một người dùng để xem sơ đồ phân tích xu hướng: vector sở thích 768 chiều dựng từ lượt thích, bình luận, chia sẻ
            và tìm kiếm, chủ đề quan tâm và các bài bảng tin sẽ ưu tiên cho người đó.
          </p>
        </div>
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400 dark:text-[#b0b3b8]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên, username hoặc email"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-full bg-gray-100 dark:bg-[#3a3b3c] text-gray-900 dark:text-[#e4e6eb] placeholder-gray-500 dark:placeholder-[#b0b3b8] focus:outline-none focus:ring-1 focus:ring-[#0866FF]"
          />
        </div>
      </Card>

      <section className="bg-white dark:bg-[#242526] rounded-2xl border border-gray-200 dark:border-[#393a3b] shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 animate-spin text-[#0866FF]" />
          </div>
        ) : error ? (
          <p className="p-6 text-sm text-gray-700 dark:text-[#e4e6eb]">{error}</p>
        ) : shown.length === 0 ? (
          <p className="p-6 text-sm text-gray-500 dark:text-[#b0b3b8]">Không có người dùng phù hợp.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-[#393a3b]">
            {shown.map((u) => (
              <li key={u.id}>
                <Link to={`/interests/${u.id}`}
                  className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-gray-50 dark:hover:bg-[#3a3b3c] transition">
                  <Avatar src={u.avatarUrl} name={u.fullName} size="md" shape="circle" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-gray-900 dark:text-[#e4e6eb] truncate">{u.fullName}</div>
                    <div className="text-xs text-gray-500 dark:text-[#b0b3b8] truncate">{u.email || `@${u.username}`}</div>
                  </div>
                  <span className="hidden sm:inline text-[11px] font-semibold text-gray-500 dark:text-[#b0b3b8]">{String(u.role)}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0866FF]">
                    Xem phân tích <ChevronRight className="w-4 h-4" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {!loading && !error && (
        <p className="text-[11px] text-gray-500 dark:text-[#b0b3b8] px-1">{shown.length} / {users.length} người dùng</p>
      )}
    </div>
  )
}

export default InterestsPage
