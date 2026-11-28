import React, { useState } from 'react'
import { InterestMap } from '../../services/interestService'
import { InterestStats } from './InterestStats'
import { InterestMapCard } from './InterestMapCard'
import { VectorCard } from './VectorCard'
import { TopicInterestList } from './TopicInterestList'
import { RecommendationList } from './RecommendationList'
import { ActivityList } from './ActivityList'

/**
 * Sơ đồ phân tích xu hướng của một người dùng, ghép các khung theo đúng thứ tự trang /interest-map phía người dùng:
 * số liệu tổng quan → sơ đồ → các chiều của vector → chủ đề quan tâm + bài sẽ ưu tiên → các tương tác gần nhất.
 */
export const UserInterestView: React.FC<{ data: InterestMap; header: React.ReactNode }> = ({ data, header }) => {
  // Di chuột vào một chủ đề trong danh sách thì viền các bài của chủ đề đó trên sơ đồ
  const [highlightTopic, setHighlightTopic] = useState<number | null>(null)

  return (
    <div className="space-y-4">
      <InterestStats data={data} header={header} />
      <InterestMapCard data={data} highlightTopic={highlightTopic} />
      <VectorCard vector={data.vector} dimensions={data.dimensions} />
      <div className="grid gap-4 lg:grid-cols-2">
        <TopicInterestList topics={data.topics} hasProfile={data.hasProfile} onHighlight={setHighlightTopic} />
        <RecommendationList items={data.recommendations} />
      </div>
      <ActivityList data={data} />
    </div>
  )
}

export default UserInterestView
