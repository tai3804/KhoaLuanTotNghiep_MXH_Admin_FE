import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Avatar from '../components/common/Avatar'
import UserInterestView from '../components/interests/UserInterestView'
import { Card } from '../components/interests/ui'
import { InterestMap, interestService } from '../services/interestService'
import { CachedUserProfile, userService } from '../services/userService'

const FRESH_MS = 2 * 60 * 1000
const mapCache = new Map<string, { at: number; map: InterestMap; profile: CachedUserProfile | null }>()

/** /interests/:userId — sơ đồ phân tích xu hướng của một người dùng (tải một lần khi vào trang) */
export const UserInterestPage: React.FC = () => {
  const { userId = '' } = useParams()
  const [data, setData] = useState<InterestMap | null>(null)
  const [profile, setProfile] = useState<CachedUserProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const startedFor = useRef<string | null>(null)

  useEffect(() => {
    // React StrictMode chạy effect hai lần ở môi trường dev: chỉ gọi API một lần cho mỗi người dùng
    if (!userId || startedFor.current === userId) return
    startedFor.current = userId
    setError(null)
    const cached = mapCache.get(userId)
    if (cached) {
      setData(cached.map)
      setProfile(cached.profile)
      setLoading(false)
      if (Date.now() - cached.at < FRESH_MS) return
    } else {
      setLoading(true)
    }
    Promise.all([interestService.getUserInterestMap(userId), userService.fetchUserProfile(userId)])
      .then(([map, prof]) => {
        mapCache.set(userId, { at: Date.now(), map, profile: prof })
        setData(map)
        setProfile(prof)
      })
      .catch((err: any) => setError(err?.response?.data?.message || err?.message || 'Không tải được sơ đồ của người dùng này'))
      .finally(() => setLoading(false))
  }, [userId])

  const back = (
    <Link to="/interests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] hover:text-[#0866FF] transition">
      <ArrowLeft className="w-3.5 h-3.5" />
      Danh sách người dùng
    </Link>
  )

  if (loading) {
    return (
      <div className="space-y-3">
        {back}
        <Card className="flex justify-center items-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#0866FF]" />
        </Card>
      </div>
    )
  }
  if (error || !data) {
    return (
      <div className="space-y-3">
        {back}
        <Card className="text-center text-sm text-gray-700 dark:text-[#e4e6eb]">{error || 'Không có dữ liệu'}</Card>
      </div>
    )
  }

  const name = profile?.fullName || 'Người dùng'
  return (
    <div className="max-w-[1000px] mx-auto space-y-3">
      {back}
      <UserInterestView
        data={data}
        header={
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={profile?.avatarUrl} name={name} size="lg" shape="circle" />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-[#e4e6eb] truncate">Sơ đồ phân tích xu hướng: {name}</h1>
              <p className="text-xs text-gray-500 dark:text-[#b0b3b8] truncate">
                {profile?.username ? `@${profile.username} · ` : ''}mã người dùng {userId}
              </p>
            </div>
          </div>
        }
      />
    </div>
  )
}

export default UserInterestPage
