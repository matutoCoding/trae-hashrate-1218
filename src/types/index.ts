export interface Pet {
  id: string
  name: string
  species: 'dog' | 'cat' | 'rabbit' | 'bird' | 'other'
  breed: string
  age: number
  ageUnit: 'month' | 'year'
  gender: 'male' | 'female' | 'neutered_male' | 'spayed_female'
  weight: number
  ownerName: string
  ownerPhone: string
  medicalHistory?: string
}

export interface SurgeryType {
  id: string
  name: string
  category: string
  estimatedDuration: number
  description?: string
}

export interface OperatingTable {
  id: string
  name: string
  code: string
  location: string
  equipment: string[]
  status: 'active' | 'maintenance' | 'disabled'
  createdAt: string
}

export type ScheduleStatus =
  | 'pending_approval'
  | 'approved_by_surgeon'
  | 'approved_by_anesthesiologist'
  | 'approved_by_director'
  | 'scheduled'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'timeout_released'
  | 'rejected_surgeon'
  | 'rejected_anesthesiologist'
  | 'rejected_director'

export type ApprovalNode = 'surgeon' | 'anesthesiologist' | 'director'

export interface ApprovalRecord {
  node: ApprovalNode
  approverId: string
  approverName: string
  action: 'approve' | 'reject'
  comment?: string
  timestamp: string
}

export interface AnesthesiaAssessment {
  assessorId: string
  assessorName: string
  physicalStatus: 'I' | 'II' | 'III' | 'IV' | 'V'
  allergyHistory?: string
  currentMedication?: string
  fastingTime?: string
  premedicationPlan?: string
  anesthesiaPlan: string
  monitoringPlan?: string
  riskAssessment: string
  assessmentTime: string
}

export interface SurgerySchedule {
  id: string
  scheduleNo: string
  surgeryTypeId: string
  surgeryTypeName: string
  petId: string
  petInfo: Pet
  operatingTableId: string
  operatingTableName: string
  surgeonId: string
  surgeonName: string
  anesthesiologistId?: string
  anesthesiologistName?: string
  scheduledDate: string
  startTime: string
  endTime: string
  estimatedDuration: number
  checkInDeadline: string
  status: ScheduleStatus
  priority: 'normal' | 'urgent' | 'emergency'
  chiefComplaint: string
  preliminaryDiagnosis: string
  surgicalPlan: string
  approvals: ApprovalRecord[]
  currentApprovalNode: ApprovalNode | null
  anesthesiaAssessment?: AnesthesiaAssessment
  actualCheckInTime?: string
  actualStartTime?: string
  actualEndTime?: string
  notes?: string
  createdAt: string
  updatedAt: string
  isFromWaitlist?: boolean
  sourceWaitlistId?: string
}

export type WaitlistStatus = 'waiting' | 'notified' | 'confirmed' | 'cancelled' | 'scheduled'

export interface WaitlistItem {
  id: string
  waitlistNo: string
  petId: string
  petInfo: Pet
  surgeryTypeId: string
  surgeryTypeName: string
  surgeonId: string
  surgeonName: string
  preferredDate: string
  reason: string
  priority: 'normal' | 'urgent' | 'emergency'
  status: WaitlistStatus
  queuePosition: number
  notifiedAt?: string
  notificationDeadline?: string
  scheduledScheduleId?: string
  contactPhone: string
  createdAt: string
  enqueuedAt: string
  updatedAt: string
}

export interface User {
  id: string
  username: string
  name: string
  role: 'surgeon' | 'anesthesiologist' | 'director' | 'receptionist' | 'admin'
  phone?: string
  email?: string
  active: boolean
}

export interface Notification {
  id: string
  type: 'approval' | 'waitlist' | 'timeout' | 'system'
  title: string
  content: string
  relatedId?: string
  relatedType?: string
  read: boolean
  recipientRole?: ApprovalNode
  createdAt: string
}

export interface SurgeryRecord {
  id: string
  scheduleId: string
  petId: string
  petInfo: Pet
  operatingTableId: string
  operatingTableName: string
  surgeonId: string
  surgeonName: string
  anesthesiologistId?: string
  anesthesiologistName?: string
  assistants: string[]
  surgeryDate: string
  startTime: string
  endTime: string
  actualDuration: number
  anesthesiaType: string
  anesthesiaAgents: string[]
  surgicalProcedure: string
  findings?: string
  complications?: string
  postOpInstructions: string
  medications: string[]
  dischargeInstructions?: string
  recordedBy: string
  recordedAt: string
  followUpDate?: string
}

export const SCHEDULE_STATUS_LABELS: Record<ScheduleStatus, string> = {
  pending_approval: '待审批',
  approved_by_surgeon: '主刀已审批',
  approved_by_anesthesiologist: '麻醉已审批',
  approved_by_director: '主任已审批',
  scheduled: '已排期',
  checked_in: '已签到',
  in_progress: '手术中',
  completed: '已完成',
  cancelled: '已取消',
  timeout_released: '超时释放',
  rejected_surgeon: '主刀驳回',
  rejected_anesthesiologist: '麻醉驳回',
  rejected_director: '主任驳回'
}

export const APPROVAL_NODE_LABELS: Record<ApprovalNode, string> = {
  surgeon: '主刀医生',
  anesthesiologist: '麻醉医师',
  director: '科室主任'
}

export const WAITLIST_STATUS_LABELS: Record<WaitlistStatus, string> = {
  waiting: '排队中',
  notified: '已通知',
  confirmed: '已确认',
  cancelled: '已取消',
  scheduled: '已排期'
}

export const PET_SPECIES_LABELS: Record<Pet['species'], string> = {
  dog: '犬',
  cat: '猫',
  rabbit: '兔',
  bird: '鸟',
  other: '其他'
}

export const PET_GENDER_LABELS: Record<Pet['gender'], string> = {
  male: '公',
  female: '母',
  neutered_male: '公(已绝育)',
  spayed_female: '母(已绝育)'
}
