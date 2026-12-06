import React from 'react';
import { InterestRecommendation } from '../../services/interestService';
import { RECOMMEND_BG } from './colors';
import { postUrl, recommendReason } from './labels';
import { Card, CardTitle, Dot, EmptyNote } from './ui';

/**
 * Các bài đầu bảng tin "Tất cả" của người dùng, lấy thẳng từ kết quả xếp hạng thật: đúng thứ hạng, điểm và lý do. Bài của chính họ không liệt kê.
 */
export const RecommendationList: React.FC<{ items: InterestRecommendation[] }> = ({ items }) => (
  <Card className="space-y-3">
    <CardTitle
      title="Bảng tin sẽ ưu tiên cho người dùng"
      description="Những bài đang đứng đầu bảng tin của người dùng, cùng thứ hạng, điểm và lý do do chính thuật toán xếp hạng bảng tin tính."
    />
    {items.length === 0 ? (
      <EmptyNote>Bảng tin của người dùng chưa có bài nào để xếp hạng.</EmptyNote>
    ) : (
      <ul className="space-y-1.5">
        {items.map((r) => (
          <li key={r.id}>
            <a href={postUrl(r.id)} target="_blank" rel="noopener"
              className="flex items-start gap-2.5 rounded-lg px-1.5 py-1.5 -mx-1.5 hover:bg-gray-50 dark:hover:bg-[#3a3b3c] transition">
              <span className="mt-1"><Dot className={RECOMMEND_BG} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-gray-900 dark:text-[#e4e6eb] line-clamp-2">{r.snippet || '(không có nội dung chữ)'}</span>
                <span className="block text-[11px] text-gray-500 dark:text-[#b0b3b8] tabular-nums">{recommendReason(r)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    )}
  </Card>
);
