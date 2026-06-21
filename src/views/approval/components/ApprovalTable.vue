<template>
  <div>
    <el-table
      :data="list"
      border
      stripe
      style="width: 100%"
      :row-class-name="getRowClass"
      empty-text="暂无审批记录"
    >
      <el-table-column prop="scheduleNo" label="排期编号" width="180" fixed />
      <el-table-column label="审批节点" width="110" align="center">
        <template #default="{ row }">
          <el-tag :type="nodeTagType(row)" effect="light" size="small">
            {{ getCurrentNodeLabel(row) }}
          </el-tag>
        </template>
      </el-table-column>      <el-table-column label="宠物信息" width="180">
        <template #default="{ row }">
          <div style="font-weight: 500">{{ row.petInfo.name }}</div>
          <div style="font-size: 12px; color: #909399">
            {{ petSpeciesLabel(row.petInfo.species) }} · {{ row.petInfo.breed }}
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="surgeryTypeName" label="手术类型" width="150" show-overflow-tooltip />
      <el-table-column label="排期" width="200">
        <template #default="{ row }">
          <div>{{ row.scheduledDate }}</div>
          <div style="font-size: 12px; color: #909399">
            {{ row.operatingTableName }} · {{ row.startTime }}-{{ row.endTime }}
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="surgeonName" label="主刀医生" width="100" />
      <el-table-column label="优先级" width="80" align="center">
        <template #default="{ row }">
          <span :class="`priority-${row.priority}`">
            {{ priorityLabel(row.priority) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)" effect="light" size="small">
            {{ statusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="驳回信息" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <template v-if="row.status.startsWith('rejected')">
            <div v-for="a in getLastRejection(row)" :key="a.timestamp">
              <el-tag type="danger" size="small" effect="plain">
                {{ APPROVAL_NODE_LABELS[a.node] }}驳回
              </el-tag>
              <span style="color: #606266; margin-left: 6px">{{ a.comment }}</span>
            </div>
          </template>
          <span v-else style="color: #c0c4cc">-</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="{ row }">
          <el-button size="small" link type="primary" @click="$emit('view-detail', row)">
            详情
          </el-button>
          <el-button
            v-if="canEdit && isMyEditTurn(row)"
            size="small"
            link
            type="primary"
            @click="$emit('edit', row)"
          >编辑重填</el-button>
          <el-button
            v-if="canApprove && isMyApprovalTurn(row)"
            size="small"
            link
            type="success"
            @click="$emit('approve', row)"
          >通过</el-button>
          <el-button
            v-if="canApprove && isMyApprovalTurn(row)"
            size="small"
            link
            type="danger"
            @click="$emit('reject', row)"
          >驳回</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import type { SurgerySchedule, ScheduleStatus, Pet, ApprovalRecord, ApprovalNode } from '@/types'
import { SCHEDULE_STATUS_LABELS, PET_SPECIES_LABELS, APPROVAL_NODE_LABELS } from '@/types'
import { getApprovalNodeByStatus, getEditorNodeByStatus, isRejectedStatus } from '@/utils/stateMachine'

const props = defineProps<{
  list: SurgerySchedule[]
  currentRole: string
  canApprove: boolean
  canEdit?: boolean
}>()

defineEmits<{
  (e: 'approve', row: SurgerySchedule): void
  (e: 'reject', row: SurgerySchedule): void
  (e: 'view-detail', row: SurgerySchedule): void
  (e: 'edit', row: SurgerySchedule): void
}>()

const nodeByRole: Record<string, ApprovalNode | null> = {
  surgeon: 'surgeon',
  anesthesiologist: 'anesthesiologist',
  director: 'director',
  admin: null,
  receptionist: null
}

function getCurrentNode(s: SurgerySchedule): ApprovalNode | null {
  if (isRejectedStatus(s.status)) {
    switch (s.status) {
      case 'rejected_surgeon': return 'surgeon'
      case 'rejected_anesthesiologist': return 'anesthesiologist'
      case 'rejected_director': return 'director'
    }
  }
  return getApprovalNodeByStatus(s.status)
}

function getCurrentNodeLabel(s: SurgerySchedule) {
  const n = getCurrentNode(s)
  const label = n ? APPROVAL_NODE_LABELS[n] : '-'
  if (isRejectedStatus(s.status)) return `${label}驳回待重填`
  return label
}

function nodeTagType(row: SurgerySchedule): any {
  if (isRejectedStatus(row.status)) return 'danger'
  const n = getCurrentNode(row)
  if (n === 'surgeon') return 'primary'
  if (n === 'anesthesiologist') return 'success'
  if (n === 'director') return 'danger'
  return 'info'
}

function isMyApprovalTurn(row: SurgerySchedule) {
  const myNode = nodeByRole[props.currentRole]
  if (!myNode) return props.currentRole === 'admin'
  const current = getApprovalNodeByStatus(row.status)
  return current === myNode
}

function isMyEditTurn(row: SurgerySchedule) {
  if (!isRejectedStatus(row.status)) return false
  const myNode = nodeByRole[props.currentRole]
  if (!myNode) return props.currentRole === 'admin'
  const editorNode = getEditorNodeByStatus(row.status)
  return editorNode === myNode
}

function petSpeciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }

function priorityLabel(p: string) {
  return { normal: '普通', urgent: '加急', emergency: '急诊' }[p] || p
}

function statusLabel(s: ScheduleStatus) { return SCHEDULE_STATUS_LABELS[s] || s }

function statusTagType(s: ScheduleStatus): any {
  if (s.startsWith('rejected')) return 'danger'
  if (s.startsWith('approved_by')) return 'primary'
  if (s === 'pending_approval') return 'warning'
  if (s === 'scheduled') return 'success'
  if (s === 'checked_in') return 'primary'
  if (s === 'in_progress') return 'success'
  if (s === 'completed') return 'info'
  if (s === 'cancelled') return 'danger'
  if (s === 'timeout_released') return 'warning'
  return ''
}

function getLastRejection(s: SurgerySchedule): ApprovalRecord[] {
  const rejections = s.approvals
    .filter(a => a.action === 'reject')
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  return rejections.length > 0 ? [rejections[0]] : []
}

function getRowClass({ row }: { row: SurgerySchedule }) {
  if (row.priority === 'emergency') return 'emergency-row'
  if (row.priority === 'urgent') return 'urgent-row'
  return ''
}
</script>

<style scoped>
:deep(.emergency-row) {
  background-color: #fef0f0 !important;
}
:deep(.urgent-row) {
  background-color: #fdf6ec !important;
}
</style>
