import React from 'react';
import { InterestMap } from '../../services/interestService';
import { InterestScatter } from './InterestScatter';
import { MapLegend } from './MapLegend';
import { Card } from './ui';

/** Khung sơ đồ: chú thích, thông báo khi chưa đủ dữ liệu, sơ đồ 2 trục chính và ghi chú cách dùng */
export const InterestMapCard: React.FC<{ data: InterestMap; highlightTopic: number | null }> = ({ data, highlightTopic }) => (
  <Card className="space-y-3">
    <MapLegend />
    {!data.hasProfile && (
      <div className="rounded-xl bg-gray-50 dark:bg-[#3a3b3c] px-3 py-2 text-xs text-gray-700 dark:text-[#e4e6eb]">
        Cần ít nhất {data.minPosts} bài đã tương tác (có vector) hoặc câu đã tìm kiếm để dựng vector sở thích (hiện có{' '}
        {data.vectorizedPosts}). Người dùng cần tương tác hoặc tìm kiếm thêm.
      </div>
    )}
    <InterestScatter data={data} highlightTopic={highlightTopic} />
    <p className="text-[11px] text-gray-500 dark:text-[#b0b3b8]">
      {data.trail.length > 0 && <>Quỹ đạo là đường nối {data.trail.length} vị trí gần nhất của vector sở thích. Mỗi tương tác chỉ dịch vector một đoạn nhỏ nên hãy dùng nút phóng to hoặc giữ Ctrl và lăn chuột để xem rõ, kéo chuột để di chuyển khi đã phóng to. </>}
      Di chuột lên chấm để xem chi tiết, bấm vào chấm bài viết để mở bài trên trang người dùng ở tab mới. Tải lại trang để xem dữ
      liệu mới nhất.
    </p>
  </Card>
);
