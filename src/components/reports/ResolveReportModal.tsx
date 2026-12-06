import React, { useState, useEffect } from 'react'
import { Report } from '../../types/report'
import { reportService } from '../../services/reportService'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Badge from '../common/Badge'
import Avatar from '../common/Avatar'
import { getMediaUrl } from '../../utils/media'
import { USER_WEB_URL } from '../interests/labels'
import { reasonLabel, statusLabel, POST_STATUS_LABEL, TARGET_LABEL } from './labels'
import {
  AlertTriangle,
  Trash2,
  XCircle,
  Heart,
  MessageCircle,
  Share2,
  Globe,
  Lock,
  Users,
  Loader2,
  User as UserIcon,
  Calendar,
  Eye,
  X,
  Copy,
  Check,
  ExternalLink,
  FileWarning,
} from 'lucide-react'

export interface ResolveReportModalProps {
  report: Report | null
  isOpen: boolean
  isLoading?: boolean
  onClose: () => void
  onResolve: (reportId: string | number, deleteTarget: boolean, action: string) => void
}

export const ResolveReportModal: React.FC<ResolveReportModalProps> = ({
  report,
  isOpen,
  isLoading = false,
  onClose,
  onResolve,
}) => {
  const [fetchedDetail, setTargetDetail] = useState<any>(null)
  const [isLoadingTarget, setIsLoadingTarget] = useState(false)
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null)
  const [failedMedia, setFailedMedia] = useState<Set<string>>(new Set())
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!isOpen || !report) {
      setTargetDetail(null)
      setPreviewMediaUrl(null)
      setFailedMedia(new Set())
      return
    }

    // If report already has detailed targetData, use it
    if (report.targetData && typeof report.targetData === 'object' && Object.keys(report.targetData).length > 0) {
      setTargetDetail(report.targetData)
      return
    }

    // Đã xem gần đây thì dùng ngay, không gọi API và không hiện vòng tải
    const cached = reportService.peekTargetDetail(report.targetType, report.targetId)
    if (cached) {
      setTargetDetail(cached)
      setIsLoadingTarget(false)
      return
    }

    // Otherwise, asynchronously fetch live target data
    let isMounted = true
    const fetchTarget = async () => {
      setIsLoadingTarget(true)
      try {
        const data = await reportService.getTargetDetail(report.targetType, report.targetId)
        if (isMounted) {
          setTargetDetail(data)
        }
      } catch (err) {
        console.warn('Failed to load target details:', err)
      } finally {
        if (isMounted) {
          setIsLoadingTarget(false)
        }
      }
    }

    fetchTarget()
    return () => {
      isMounted = false
    }
  }, [isOpen, report])

  if (!report) return null

  // Dùng ngay bản đã lưu (nếu có) ở chính lần vẽ đầu, để mở lại không nháy thông báo "không tìm thấy"
  const targetDetail = fetchedDetail ?? reportService.peekTargetDetail(report.targetType, report.targetId)

  const renderPostPreview = () => {
    if (isLoadingTarget) {
      return (
        <div className="p-6 rounded-2xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 border border-[#E4E6EB] dark:border-[#393A3B] flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-6 h-6 text-[#0866FF] animate-spin" />
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Đang tải nội dung bài viết bị khiếu nại...</p>
        </div>
      )
    }

    if (!targetDetail) {
      return (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold">Không tìm thấy bài viết mục tiêu (ID: #{report.targetId})</p>
            <p className="text-[11px] mt-0.5 text-amber-600 dark:text-amber-300">
              Bài viết có thể đã bị tác giả tự xóa hoặc đã được hệ thống xử lý trước đó. Bạn vẫn có thể đóng hoặc xác nhận hoàn tất báo cáo này.
            </p>
          </div>
        </div>
      )
    }

    const media: { url: string; type: string }[] = Array.isArray(targetDetail.media)
      ? targetDetail.media
      : ((targetDetail.mediaUrls || []) as string[]).map((url) => ({ url, type: 'IMAGE' }))
    const hasVideo = media.some((m) => m.type === 'VIDEO')
    const markFailed = (url: string) => setFailedMedia((prev) => new Set(prev).add(url))
    const author = targetDetail.author || {}

    return (
      <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] shadow-xs overflow-hidden">
        {/* Post Author Header */}
        <div className="p-4 flex items-center justify-between border-b border-[#E4E6EB] dark:border-[#393A3B] bg-[#F0F2F5]/50 dark:bg-[#3A3B3C]/20">
          <div className="flex items-center gap-3">
            <Avatar
              src={author.avatarUrl}
              name={author.fullName || author.username}
              size="md"
              shape="rounded"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#050505] dark:text-[#E4E6EB]">
                  {author.fullName || 'Thành viên'}
                </span>
                {author.username && (
                  <span className="text-xs text-[#65676B] dark:text-[#B0B3B8] font-medium">
                    @{author.username}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#65676B] dark:text-[#B0B3B8] mt-0.5">
                <Calendar className="w-3 h-3" />
                <span>{targetDetail.createdAt ? new Date(targetDetail.createdAt).toLocaleString('vi-VN') : 'Gần đây'}</span>
                <span>•</span>
                <span className="flex items-center gap-1 font-medium text-[#65676B] dark:text-[#B0B3B8]">
                  {targetDetail.privacy === 'PUBLIC' ? (
                    <>
                      <Globe className="w-3 h-3" /> Công khai
                    </>
                  ) : targetDetail.privacy === 'FRIENDS' ? (
                    <>
                      <Users className="w-3 h-3" /> Bạn bè
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" /> Riêng tư
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          <Badge variant={targetDetail.status === 'DELETED' || targetDetail.status === 'HIDDEN' ? 'danger' : 'success'} size="sm">
            {POST_STATUS_LABEL[targetDetail.status] || targetDetail.status || 'Đang hiển thị'}
          </Badge>
        </div>

        {/* Post Text Content */}
        <div className="p-4 space-y-3">
          {targetDetail.content ? (
            <p className="text-sm text-[#050505] dark:text-[#E4E6EB] whitespace-pre-line leading-relaxed selection:bg-[#0866FF]/20">
              {targetDetail.content}
            </p>
          ) : (
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] italic">Bài viết không có văn bản mô tả.</p>
          )}

          {/* Ảnh / video đính kèm */}
          {media.length > 0 && (
            <div
              className={`mt-3 grid gap-2 ${
                hasVideo || media.length === 1 ? 'grid-cols-1' : media.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {media.map((m, idx) =>
                failedMedia.has(m.url) ? (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]/40 border border-[#E4E6EB] dark:border-[#393A3B] flex items-center gap-3 text-xs text-[#65676B] dark:text-[#B0B3B8]"
                  >
                    <FileWarning className="w-5 h-5 shrink-0" />
                    <span className="flex-1">Không tải được {m.type === 'VIDEO' ? 'video' : 'ảnh'} này trong trang quản trị.</span>
                    <a
                      href={getMediaUrl(m.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#0866FF] dark:text-[#2D88FF] hover:underline"
                    >
                      Mở trong tab mới
                    </a>
                  </div>
                ) : m.type === 'VIDEO' ? (
                  <video
                    key={idx}
                    src={getMediaUrl(m.url)}
                    controls
                    preload="metadata"
                    onError={() => markFailed(m.url)}
                    className="w-full max-h-80 rounded-lg bg-black border border-[#E4E6EB] dark:border-[#393A3B]"
                  />
                ) : (
                  <div
                    key={idx}
                    onClick={() => setPreviewMediaUrl(m.url)}
                    className="relative group aspect-video sm:aspect-square bg-black/10 rounded-lg overflow-hidden cursor-pointer border border-[#E4E6EB] dark:border-[#393A3B]"
                  >
                    <img
                      src={getMediaUrl(m.url)}
                      alt={`Ảnh đính kèm ${idx + 1}`}
                      onError={() => markFailed(m.url)}
                      className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                      <Eye className="w-4 h-4" />
                      <span>Xem ảnh</span>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Post Metrics Footer */}
        <div className="px-4 py-2.5 bg-[#F0F2F5]/80 dark:bg-[#3A3B3C]/20 border-t border-[#E4E6EB] dark:border-[#393A3B] flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-[#FA383E]">
              <Heart className="w-3.5 h-3.5 fill-[#FA383E]" />
              {targetDetail.likeCount ?? 0} Thích
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#0866FF]">
              <MessageCircle className="w-3.5 h-3.5" />
              {targetDetail.commentCount ?? 0} Bình luận
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#65676B] dark:text-[#B0B3B8]">
              <Share2 className="w-3.5 h-3.5" />
              {targetDetail.shareCount ?? 0} Chia sẻ
            </span>
          </div>
        </div>
      </div>
    )
  }

  const renderUserPreview = () => {
    if (isLoadingTarget) {
      return (
        <div className="p-6 rounded-2xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 border border-[#E4E6EB] dark:border-[#393A3B] flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-6 h-6 text-[#0866FF] animate-spin" />
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Đang tải hồ sơ người dùng bị báo cáo...</p>
        </div>
      )
    }

    if (!targetDetail) {
      return (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold">Không tìm thấy thông tin tài khoản (ID: #{report.targetId})</p>
            <p className="text-[11px] mt-0.5 text-amber-600 dark:text-amber-300">
              Tài khoản có thể đã bị xóa hoặc không tồn tại trong hệ thống.
            </p>
          </div>
        </div>
      )
    }

    return (
      <div className="rounded-2xl bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#393A3B] p-4 flex items-center gap-4">
        <Avatar
          src={targetDetail.avatarUrl}
          name={targetDetail.fullName || targetDetail.username}
          size="xl"
          shape="rounded"
        />
        <div className="space-y-1">
          <h4 className="font-bold text-base text-[#050505] dark:text-[#E4E6EB]">{targetDetail.fullName}</h4>
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">@{targetDetail.username || 'user'}</p>
          {targetDetail.bio && (
            <p className="text-xs text-[#050505] dark:text-[#E4E6EB] italic pt-1">"{targetDetail.bio}"</p>
          )}
        </div>
      </div>
    )
  }

  const renderUnsupportedPreview = () => (
    <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/40 border border-[#E4E6EB] dark:border-[#393A3B] flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-[#65676B] dark:text-[#B0B3B8]" />
      <div>
        <p className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
          Chưa xem trước được nội dung {TARGET_LABEL[report.targetType] || 'mục tiêu'}
        </p>
        <p className="text-[11px] mt-0.5 text-[#65676B] dark:text-[#B0B3B8]">
          Hãy dựa vào lý do và ghi chú của người báo cáo ở trên. Mã đối tượng: #{report.targetId}
        </p>
      </div>
    </div>
  )

  const isPending = report.status === 'PENDING'

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isPending ? `Xử Lý Báo Cáo Vi Phạm #${report.id}` : `Chi Tiết Báo Cáo #${report.id}`}
        description={`Báo cáo ${TARGET_LABEL[report.targetType] || report.targetType} · ${statusLabel(report.status)}`}
        maxWidth="2xl"
        footer={
          isPending ? (
            <div className="flex items-center justify-between w-full">
              <Button variant="outline" size="sm" onClick={() => onResolve(report.id, false, 'DISMISS')} disabled={isLoading}>
                <XCircle className="w-4 h-4 mr-1.5 text-[#65676B] dark:text-[#B0B3B8]" />
                Bác bỏ (không vi phạm)
              </Button>
              <Button variant="danger" size="sm" onClick={() => onResolve(report.id, true, 'DELETE_AND_RESOLVE')} isLoading={isLoading}>
                <Trash2 className="w-4 h-4 mr-1.5" />
                Chấp nhận &amp; gỡ nội dung
              </Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={onClose}>
              Đóng
            </Button>
          )
        }
      >
        <div className="space-y-5">
          {/* Report Complaint Summary Header */}
          <div className="p-4 rounded-2xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/30 border border-[#E4E6EB] dark:border-[#393A3B] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#65676B] dark:text-[#B0B3B8] uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#FA383E]" />
                  Lý do báo cáo:
                </span>
                <Badge variant="danger" size="sm">
                  {reasonLabel(report.reason)}
                </Badge>
              </div>

              <span className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                Gửi lúc: {report.createdAt ? new Date(report.createdAt).toLocaleString('vi-VN') : 'Mới'}
              </span>
            </div>

            {/* Reporter info & Note */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-[#3A3B3C]/60 border border-[#E4E6EB]/60 dark:border-[#393A3B]/60">
                <span className="text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8] block mb-1">Người gửi khiếu nại:</span>
                <div className="flex items-center gap-2">
                  <Avatar
                    src={report.reporter?.avatarUrl}
                    name={report.reporter?.fullName || report.reporter?.username || 'Người dùng'}
                    size="xs"
                    shape="rounded"
                  />
                  <span className="font-semibold text-[#050505] dark:text-[#E4E6EB]">
                    {report.reporter?.fullName || report.reporterId || 'Người dùng ẩn danh'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white/70 dark:bg-[#3A3B3C]/60 border border-[#E4E6EB]/60 dark:border-[#393A3B]/60">
                <span className="text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8] block mb-1">Ghi chú từ người báo cáo:</span>
                <p className="text-[#050505] dark:text-[#E4E6EB] italic whitespace-pre-line break-words">
                  "{report.description || 'Không có ghi chú thêm.'}"
                </p>
              </div>
            </div>
          </div>

          {report.appealedAt && (
            <div className="rounded-xl border border-[#0866FF]/30 bg-[#E7F3FF]/60 dark:bg-[#0866FF]/10 p-3 text-xs">
              <p className="font-semibold text-[#0866FF] dark:text-[#2D88FF] mb-1">
                Người báo cáo yêu cầu xem xét lại · {new Date(report.appealedAt).toLocaleString('vi-VN')}
              </p>
              <p className="text-[#050505] dark:text-[#E4E6EB] whitespace-pre-line break-words">
                {report.appealMessage || 'Không có nội dung.'}
              </p>
            </div>
          )}

          {/* Reported Target Live Preview Section */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#0866FF]" />
                Nội dung bị báo cáo ({TARGET_LABEL[report.targetType] || report.targetType})
              </h4>
              {report.targetType === 'POST' && (
                <a
                  href={`${USER_WEB_URL}/posts/${report.targetId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CED0D4] dark:border-[#393A3B] text-xs font-semibold text-[#0866FF] dark:text-[#2D88FF] hover:bg-[#E7F3FF] dark:hover:bg-[#0866FF]/10 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Xem bài viết
                </a>
              )}
            </div>

            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/40 border border-[#E4E6EB] dark:border-[#393A3B]">
              <span className="text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8] shrink-0">
                {report.targetType === 'POST' ? 'Mã bài viết:' : 'Mã đối tượng:'}
              </span>
              <code className="flex-1 min-w-0 text-[11px] font-mono text-[#050505] dark:text-[#E4E6EB] break-all select-all">
                {report.targetId}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(report.targetId)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
                className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0866FF] dark:text-[#2D88FF] hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Đã chép' : 'Sao chép'}
              </button>
            </div>

            {report.targetType === 'POST'
              ? renderPostPreview()
              : report.targetType === 'USER'
              ? renderUserPreview()
              : renderUnsupportedPreview()}
          </div>

          {/* Kết quả xử lý (chỉ khi báo cáo đã được xử lý) */}
          {!isPending && (
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/30 border border-[#E4E6EB] dark:border-[#393A3B] text-xs space-y-1">
              <p className="font-bold text-[#050505] dark:text-[#E4E6EB]">Kết quả: {statusLabel(report.status)}</p>
              {report.resolvedAt && (
                <p className="text-[#65676B] dark:text-[#B0B3B8]">
                  Xử lý lúc {new Date(report.resolvedAt).toLocaleString('vi-VN')}
                </p>
              )}
              {report.resolutionNotes && <p className="text-[#65676B] dark:text-[#B0B3B8] italic">"{report.resolutionNotes}"</p>}
            </div>
          )}
        </div>
      </Modal>

      {/* Full Image Zoom Preview Modal */}
      {previewMediaUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewMediaUrl(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-black border border-white/10 shadow-2xl">
            <button
              onClick={() => setPreviewMediaUrl(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={getMediaUrl(previewMediaUrl)}
              alt="Full Preview"
              className="w-full h-full object-contain max-h-[85vh]"
            />
          </div>
        </div>
      )}
    </>
  )
}

export default ResolveReportModal

