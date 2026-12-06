export interface ActivityHeatmapData {
  days: string[]
  hours: number[]
  matrix: number[][]
  peakTimeRange: string
  peakDay: string
  eveningActivityRatio: number
  totalWeeklyInteractions: number
}

export interface TrendingHashtag {
  rank: number
  tag: string
  category: string
  postCount: number
  growthPercentage: number
  engagementScore: number
  status: 'SAFE' | 'VIRAL' | 'REVIEW' | string
}

export interface DemographicsData {
  deviceDistribution: Record<string, number>
  browserDistribution: Record<string, number>
  ageGroupDistribution: Record<string, number>
  averageRetentionRate: number
  dailyActiveRatio: number
}


export interface TopicPost {
  id: string
  authorId: string
  snippet: string
  createdAt?: string
}

export interface TrendingTopic {
  id: number
  posts: number
  previousPosts: number
  growthPercent: number
  burstScore: number
  trending: boolean
  engagement: number
  authors: number
  cohesion: number
  hashtags: string[]
  representativeSnippet: string
  members: TopicPost[]
}

export interface TrendingTopicsReport {
  days: number
  totalPosts: number
  k: number
  silhouette: number
  topics: TrendingTopic[]
}
