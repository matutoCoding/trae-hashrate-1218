import type {
  SurgerySchedule,
  ScheduleStatus,
  ApprovalNode,
  ApprovalRecord,
  User,
  Notification
} from '@/types'
import { scheduleRepository, notificationRepository } from '@/utils/storage'
import { generateId } from '@/utils/storage'

export interface StateTransition {
  from: ScheduleStatus[]
  to: ScheduleStatus
  action: string
  node?: ApprovalNode
}

export const APPROVAL_TRANSITIONS: StateTransition[] = [
  {
    from: ['pending_approval', 'rejected_surgeon', 'rejected_anesthesiologist'],
    to: 'approved_by_surgeon',
    action: 'approve',
    node: 'surgeon'
  },
  {
    from: ['pending_approval'],
    to: 'rejected_surgeon',
    action: 'reject',
    node: 'surgeon'
  },
  {
    from: ['approved_by_surgeon', 'rejected_director'],
    to: 'approved_by_anesthesiologist',
    action: 'approve',
    node: 'anesthesiologist'
  },
  {
    from: ['approved_by_surgeon'],
    to: 'rejected_anesthesiologist',
    action: 'reject',
    node: 'anesthesiologist'
  },
  {
    from: ['approved_by_anesthesiologist'],
    to: 'approved_by_director',
    action: 'approve',
    node: 'director'
  },
  {
    from: ['approved_by_anesthesiologist'],
    to: 'rejected_director',
    action: 'reject',
    node: 'director'
  }
]

export const OPERATION_TRANSITIONS: StateTransition[] = [
  { from: ['approved_by_director'], to: 'scheduled', action: 'schedule' },
  { from: ['scheduled'], to: 'checked_in', action: 'checkin' },
  { from: ['checked_in'], to: 'in_progress', action: 'start' },
  { from: ['in_progress'], to: 'completed', action: 'complete' },
  { from: ['scheduled'], to: 'timeout_released', action: 'timeout' },
  {
    from: [
      'scheduled', 'checked_in', 'in_progress',
      'approved_by_director', 'approved_by_anesthesiologist',
      'approved_by_surgeon', 'pending_approval',
      'rejected_surgeon', 'rejected_anesthesiologist', 'rejected_director'
    ],
    to: 'cancelled',
    action: 'cancel'
  }
]

export const ALL_TRANSITIONS = [...APPROVAL_TRANSITIONS, ...OPERATION_TRANSITIONS]

export function getApprovalNodeByStatus(status: ScheduleStatus): ApprovalNode | null {
  switch (status) {
    case 'pending_approval':
      return 'surgeon'
    case 'approved_by_surgeon':
      return 'anesthesiologist'
    case 'approved_by_anesthesiologist':
      return 'director'
    case 'approved_by_director':
      return null
    default:
      return null
  }
}

export function getEditorNodeByStatus(status: ScheduleStatus): ApprovalNode | null {
  switch (status) {
    case 'pending_approval':
    case 'rejected_surgeon':
    case 'rejected_anesthesiologist':
      return 'surgeon'
    case 'rejected_director':
      return 'anesthesiologist'
    default:
      return null
  }
}

export function getNextApprovalNode(current: ApprovalNode | null): ApprovalNode | null {
  if (!current) return 'surgeon'
  switch (current) {
    case 'surgeon':
      return 'anesthesiologist'
    case 'anesthesiologist':
      return 'director'
    case 'director':
      return null
    default:
      return null
  }
}

export function getPreviousApprovalNode(current: ApprovalNode | null): ApprovalNode | null {
  switch (current) {
    case 'surgeon':
      return null
    case 'anesthesiologist':
      return 'surgeon'
    case 'director':
      return 'anesthesiologist'
    default:
      return null
  }
}

export function getStatusAfterResubmit(status: ScheduleStatus): ScheduleStatus | null {
  switch (status) {
    case 'pending_approval':
    case 'rejected_surgeon':
    case 'rejected_anesthesiologist':
      return 'approved_by_surgeon'
    case 'rejected_director':
      return 'approved_by_anesthesiologist'
    default:
      return null
  }
}

export function getPendingStatusesByNode(node: ApprovalNode | null): ScheduleStatus[] {
  if (!node) return []
  switch (node) {
    case 'surgeon':
      return ['pending_approval', 'rejected_surgeon', 'rejected_anesthesiologist']
    case 'anesthesiologist':
      return ['approved_by_surgeon', 'rejected_director']
    case 'director':
      return ['approved_by_anesthesiologist']
    default:
      return []
  }
}

export function getEditorStatuses(): ScheduleStatus[] {
  return ['pending_approval', 'rejected_surgeon', 'rejected_anesthesiologist', 'rejected_director']
}

export function isRejectedStatus(status: ScheduleStatus): boolean {
  return status.startsWith('rejected_')
}

export function canTransition(
  currentStatus: ScheduleStatus,
  action: string,
  node?: ApprovalNode
): ScheduleStatus | null {
  for (const t of ALL_TRANSITIONS) {
    if (
      t.action === action &&
      t.from.includes(currentStatus) &&
      (!node || t.node === node)
    ) {
      return t.to
    }
  }
  return null
}

export function getAvailableActions(currentStatus: ScheduleStatus): StateTransition[] {
  return ALL_TRANSITIONS.filter(t => t.from.includes(currentStatus))
}

export function addApprovalRecord(
  schedule: SurgerySchedule,
  node: ApprovalNode,
  approver: User,
  action: 'approve' | 'reject',
  comment?: string
): ApprovalRecord {
  const record: ApprovalRecord = {
    node,
    approverId: approver.id,
    approverName: approver.name,
    action,
    comment,
    timestamp: new Date().toISOString()
  }
  schedule.approvals.push(record)
  return record
}

export function createApprovalNotification(
  schedule: SurgerySchedule,
  node: ApprovalNode,
  action: 'approve' | 'reject',
  comment?: string
): Notification {
  const title = action === 'approve' ? '审批通过通知' : '审批驳回通知'
  const content = action === 'approve'
    ? `${schedule.scheduleNo} 已通过审批，宠物：${schedule.petInfo.name}，手术：${schedule.surgeryTypeName}`
    : `${schedule.scheduleNo} 被${nodeLabel(node)}驳回，宠物：${schedule.petInfo.name}，原因：${comment || '未填写'}`

  const recipientRole = action === 'reject' ? getApprovalNodeByStatus(schedule.status) : undefined

  const notification: Notification = {
    id: generateId(),
    type: 'approval',
    title,
    content,
    relatedId: schedule.id,
    relatedType: 'schedule',
    read: false,
    recipientRole,
    createdAt: new Date().toISOString()
  }
  return notificationRepository.save(notification)
}

function nodeLabel(node: ApprovalNode) {
  const map: Record<ApprovalNode, string> = {
    surgeon: '主刀',
    anesthesiologist: '麻醉',
    director: '主任'
  }
  return map[node]
}

export function createSystemNotification(
  type: Notification['type'],
  title: string,
  content: string,
  relatedId?: string,
  relatedType?: string
): Notification {
  const notification: Notification = {
    id: generateId(),
    type,
    title,
    content,
    relatedId,
    relatedType,
    read: false,
    createdAt: new Date().toISOString()
  }
  return notificationRepository.save(notification)
}

export function approveSchedule(
  schedule: SurgerySchedule,
  approver: User,
  node: ApprovalNode,
  comment?: string
): SurgerySchedule | null {
  const targetStatus = canTransition(schedule.status, 'approve', node)
  if (!targetStatus) {
    return null
  }

  addApprovalRecord(schedule, node, approver, 'approve', comment)

  if (targetStatus === 'approved_by_director') {
    schedule.status = 'scheduled'
    schedule.currentApprovalNode = null
  } else {
    schedule.status = targetStatus
    schedule.currentApprovalNode = getApprovalNodeByStatus(targetStatus)
  }

  createApprovalNotification(schedule, node, 'approve')
  return scheduleRepository.save(schedule)
}

export function rejectSchedule(
  schedule: SurgerySchedule,
  approver: User,
  node: ApprovalNode,
  comment: string
): SurgerySchedule | null {
  const targetStatus = canTransition(schedule.status, 'reject', node)
  if (!targetStatus) {
    return null
  }

  addApprovalRecord(schedule, node, approver, 'reject', comment)
  schedule.status = targetStatus
  schedule.currentApprovalNode = getApprovalNodeByStatus(targetStatus)

  createApprovalNotification(schedule, node, 'reject', comment)
  return scheduleRepository.save(schedule)
}

export function resubmitSchedule(schedule: SurgerySchedule): SurgerySchedule | null {
  const targetStatus = getStatusAfterResubmit(schedule.status)
  if (!targetStatus) {
    return null
  }

  if (targetStatus === 'approved_by_director') {
    schedule.status = 'scheduled'
    schedule.currentApprovalNode = null
  } else {
    schedule.status = targetStatus
    schedule.currentApprovalNode = getApprovalNodeByStatus(targetStatus)
  }

  createSystemNotification(
    'approval',
    '排期重填已提交',
    `${schedule.scheduleNo} 已重新提交审批，宠物：${schedule.petInfo.name}`,
    schedule.id,
    'schedule'
  )

  return scheduleRepository.save(schedule)
}

export function checkInSchedule(scheduleId: string): SurgerySchedule | null {
  const schedule = scheduleRepository.findById(scheduleId)
  if (!schedule) return null

  const targetStatus = canTransition(schedule.status, 'checkin')
  if (!targetStatus) return null

  schedule.status = targetStatus
  schedule.actualCheckInTime = new Date().toISOString()
  return scheduleRepository.save(schedule)
}

export function startSurgery(scheduleId: string): SurgerySchedule | null {
  const schedule = scheduleRepository.findById(scheduleId)
  if (!schedule) return null

  const targetStatus = canTransition(schedule.status, 'start')
  if (!targetStatus) return null

  schedule.status = targetStatus
  schedule.actualStartTime = new Date().toISOString()
  return scheduleRepository.save(schedule)
}

export function completeSurgery(scheduleId: string): SurgerySchedule | null {
  const schedule = scheduleRepository.findById(scheduleId)
  if (!schedule) return null

  const targetStatus = canTransition(schedule.status, 'complete')
  if (!targetStatus) return null

  schedule.status = targetStatus
  schedule.actualEndTime = new Date().toISOString()

  createSystemNotification(
    'system',
    '手术完成',
    `${schedule.scheduleNo} 已完成，宠物：${schedule.petInfo.name}`,
    schedule.id,
    'schedule'
  )

  return scheduleRepository.save(schedule)
}

export function cancelSchedule(
  scheduleId: string,
  reason?: string
): SurgerySchedule | null {
  const schedule = scheduleRepository.findById(scheduleId)
  if (!schedule) return null

  const targetStatus = canTransition(schedule.status, 'cancel')
  if (!targetStatus) return null

  schedule.status = targetStatus
  if (reason) {
    schedule.notes = (schedule.notes ? schedule.notes + '\n' : '') + '取消原因：' + reason
  }

  createSystemNotification(
    'system',
    '手术排期取消',
    `${schedule.scheduleNo} 已取消，宠物：${schedule.petInfo.name}`,
    schedule.id,
    'schedule'
  )

  return scheduleRepository.save(schedule)
}

export function timeoutReleaseSchedule(scheduleId: string): SurgerySchedule | null {
  const schedule = scheduleRepository.findById(scheduleId)
  if (!schedule) return null

  const targetStatus = canTransition(schedule.status, 'timeout')
  if (!targetStatus) return null

  schedule.status = targetStatus
  schedule.notes = (schedule.notes ? schedule.notes + '\n' : '') +
    `超时释放时间：${new Date().toLocaleString()}`

  createSystemNotification(
    'timeout',
    '超时自动释放',
    `${schedule.scheduleNo} 因超时未签到已自动释放，宠物：${schedule.petInfo.name}`,
    schedule.id,
    'schedule'
  )

  return scheduleRepository.save(schedule)
}
