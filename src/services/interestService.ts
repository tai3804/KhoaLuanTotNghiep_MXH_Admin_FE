import api from './api';

export interface InterestPostPoint {
  id: string;
  x: number;
  y: number;
  topic: number;
  snippet: string;
  /** bài đăng trong 24 giờ gần đây */
  recent: boolean;
}

export interface InterestTopic {
  id: number;
  label: string;
  hashtags: string[];
  posts: number;
  x: number;
  y: number;
  /** cosine giữa vector sở thích và tâm chủ đề */
  affinity: number;
  /** tỉ trọng (theo trọng số) các tương tác (kể cả tìm kiếm) thuộc chủ đề này */
  share: number;
}

/** Loại tương tác góp vào vector sở thích; trọng số: thích 1, bình luận 2, chia sẻ 3, tìm kiếm 1 */
export type InterestAction = 'REACTION' | 'COMMENT' | 'SHARE' | 'SEARCH';

/** Tương tác với một bài viết (không gồm tìm kiếm) */
export type PostAction = Exclude<InterestAction, 'SEARCH'>;

export interface InterestInteractedPost {
  id: string;
  x: number;
  y: number;
  topic: number;
  action: PostAction;
  count: number;
  weight: number;
  snippet: string;
  lastAt: string | null;
}

export interface InterestSearchPoint {
  query: string;
  x: number;
  y: number;
  topic: number;
  weight: number;
  at: string;
}

export interface InterestTrailPoint {
  x: number;
  y: number;
  at: string;
  action: InterestAction;
  /** có khi bước này là tương tác với bài */
  postId: string | null;
  /** có khi bước này là tìm kiếm */
  query: string | null;
}

/** Mã lý do do thuật toán xếp hạng bảng tin trả về */
export type RecommendReason =
  | 'friend' | 'following' | 'group' | 'interacted' | 'collaborative' | 'content' | 'popular' | 'recent' | 'search';

/** Một bài ở đầu bảng tin "Tất cả" của người dùng, lấy thẳng từ kết quả xếp hạng thật (cùng thứ hạng, điểm và lý do) */
export interface InterestRecommendation {
  id: string;
  snippet: string;
  /** thứ hạng thật trong bảng tin (1 = đầu bảng tin) */
  rank: number;
  /** điểm xếp hạng của bảng tin */
  score: number;
  reason: RecommendReason;
  /** câu tìm kiếm khi reason = search */
  query: string | null;
  /** độ giống (cosine) với vector sở thích; null khi chưa có hồ sơ hoặc bài chưa có vector */
  similarity: number | null;
  /** mức cộng điểm nội dung (0..1) suy ra từ độ giống */
  boost: number;
  topic: number;
  /** toạ độ trên mặt phẳng PCA; null nếu bài chưa có vector */
  x: number | null;
  y: number | null;
}

export interface InterestMap {
  dimensions: number;
  explainedX: number;
  explainedY: number;
  posts: InterestPostPoint[];
  topics: InterestTopic[];
  hasProfile: boolean;
  interactionCount: number;
  vectorizedPosts: number;
  minPosts: number;
  userX: number | null;
  userY: number | null;
  vector: number[] | null;
  interacted: InterestInteractedPost[];
  searches: InterestSearchPoint[];
  trail: InterestTrailPoint[];
  recommendations: InterestRecommendation[];
  computedAt: string;
}

export const interestService = {
  /** Sơ đồ phân tích xu hướng của một người dùng (chỉ ADMIN) */
  getUserInterestMap: async (userId: string): Promise<InterestMap> => {
    const res = await api.get(`/api/v1/posts/admin/users/${userId}/interest-map`);
    return (res.data?.data || res.data) as InterestMap;
  },
};
