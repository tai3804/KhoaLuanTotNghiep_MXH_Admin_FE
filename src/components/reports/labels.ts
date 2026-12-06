import type { ReportStatus } from '../../types/report'

export const REASON_LABEL: Record<string, string> = {
  SPAM: 'Spam / Quảng cáo',
  HATE_SPEECH: 'Ngôn từ thù ghét',
  HARASSMENT: 'Quấy rối',
  NUDITY_OR_SEXUAL: 'Nội dung nhạy cảm',
  VIOLENCE: 'Bạo lực',
  FALSE_INFORMATION: 'Thông tin sai lệch',
  SCAM_OR_FRAUD: 'Lừa đảo',
  OTHER: 'Khác',
}

export const reasonLabel = (reason: string) => REASON_LABEL[reason] || reason

export const STATUS_LABEL: Record<ReportStatus, string> = {
  PENDING: 'Chờ xử lý',
  IN_PROGRESS: 'Đang xử lý',
  RESOLVED: 'Đã giải quyết',
  DISMISSED: 'Đã bác bỏ',
}

export const statusLabel = (status: string) => STATUS_LABEL[status as ReportStatus] || status

export const TARGET_LABEL: Record<string, string> = {
  POST: 'bài viết',
  COMMENT: 'bình luận',
  USER: 'người dùng',
  GROUP: 'hội nhóm',
}

export const POST_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Đang hiển thị',
  PUBLISHED: 'Đang hiển thị',
  PENDING_APPROVAL: 'Chờ duyệt',
  HIDDEN: 'Đã ẩn',
  DELETED: 'Đã xóa',
}
