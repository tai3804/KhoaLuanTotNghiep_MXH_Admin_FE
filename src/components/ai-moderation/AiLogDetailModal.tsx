import React from 'react'
import { Undo2, ShieldCheck } from 'lucide-react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import { AiModerationLog } from '../../types/ai'

interface Props {
  log: AiModerationLog | null
  onClose: () => void
  onUndo: (log: AiModerationLog) => void
  isUndoing: boolean
}

const ACTION_LABEL: Record<string, string> = {
  ALLOW: 'Cho phép',
  WARN_USER: 'Cảnh báo tác giả',
  AUTO_HIDE: 'Tự động ẩn bài',
  DELETE_POST: 'Tự động gỡ bài',
}

/** AI đã ẩn/gỡ bài thì admin (quyền cao hơn AI) có thể hoàn tác nếu chưa hoàn tác. */
export const canUndoAiAction = (log: AiModerationLog) =>
  log.targetType === 'POST' && (log.actionTaken === 'AUTO_HIDE' || log.actionTaken === 'DELETE_POST') && !log.overriddenAt

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-[130px_1fr] gap-3 py-2.5 border-b border-[#E4E6EB] dark:border-[#393A3B] last:border-0">
    <dt className="text-xs font-bold uppercase tracking-wide text-[#65676B] dark:text-[#B0B3B8]">{label}</dt>
    <dd className="text-sm text-[#050505] dark:text-[#E4E6EB] break-words min-w-0">{children}</dd>
  </div>
)

export const AiLogDetailModal: React.FC<Props> = ({ log, onClose, onUndo, isUndoing }) => {
  if (!log) return null
  const percentage = Math.round((log.toxicityScore || 0) * 100)
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Chi tiết quyết định của AI"
      description={log.createdAt ? new Date(log.createdAt).toLocaleString('vi-VN') : undefined}
      maxWidth="2xl"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          {canUndoAiAction(log) && (
            <Button variant="danger" onClick={() => onUndo(log)} isLoading={isUndoing}>
              <Undo2 className="w-4 h-4 mr-1.5" /> Hoàn tác quyết định của AI
            </Button>
          )}
        </div>
      }
    >
      {log.overriddenAt && (
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-[#DCFCE7] dark:bg-[#31A24C]/15 text-[#31A24C] px-3.5 py-2.5 text-sm font-semibold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Quản trị viên đã hoàn tác quyết định này lúc {new Date(log.overriddenAt).toLocaleString('vi-VN')}
        </div>
      )}
      <dl>
        <Row label="Hành động AI">
          <span className="font-semibold">{ACTION_LABEL[log.actionTaken] || log.actionTaken}</span>{' '}
          <span className="font-mono text-xs text-[#65676B] dark:text-[#B0B3B8]">({log.actionTaken})</span>
          {log.isFallback && <span className="ml-2 text-xs text-[#65676B] dark:text-[#B0B3B8]">· Bộ lọc dự phòng</span>}
        </Row>
        <Row label="Điểm vi phạm">
          <span className="font-bold">{percentage}%</span>
        </Row>
        <Row label="Danh mục / Mức độ">
          {log.category || 'NONE'} · {log.severity || 'LOW'}
        </Row>
        <Row label="Lý do của AI">{log.reason || '-'}</Row>
        <Row label="Nội dung">
          <p className="whitespace-pre-wrap rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] p-3 text-sm">
            {log.contentSnippet || '(Không có nội dung)'}
          </p>
        </Row>
        {log.extractedKeywords && <Row label="Từ nhạy cảm">{log.extractedKeywords}</Row>}
        <Row label="Đối tượng">
          {log.targetType} · <span className="font-mono text-xs break-all">{log.targetId}</span>
        </Row>
        {log.authorId && (
          <Row label="Tác giả">
            <span className="font-mono text-xs break-all">{log.authorId}</span>
          </Row>
        )}
        {log.reportId && (
          <Row label="Báo cáo liên quan">
            <span className="font-mono text-xs break-all">{log.reportId}</span>
          </Row>
        )}
      </dl>
      {canUndoAiAction(log) && (
        <p className="mt-3 text-xs text-[#65676B] dark:text-[#B0B3B8]">
          Hoàn tác sẽ khôi phục bài viết; báo cáo liên quan (nếu có) quay về "Chờ xử lý" để quản trị viên quyết định lại.
        </p>
      )}
    </Modal>
  )
}

export default AiLogDetailModal
