<template>
  <el-dialog
    :model-value="modelValue"
    @update:model-value="(v: boolean) => emit('update:modelValue', v)"
    title="手术排期详情"
    width="1000px"
  >
    <div v-if="schedule" class="detail-container">
      <el-descriptions :column="3" border size="default">
        <el-descriptions-item label="排期编号" :span="1">
          <strong>{{ schedule.scheduleNo }}</strong>
          <el-tag
            :type="statusTagType(schedule.status)"
            effect="light"
            style="margin-left: 8px"
          >{{ statusLabel(schedule.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="优先级" :span="1">
          <span :class="`priority-${schedule.priority}`">
            {{ priorityLabel(schedule.priority) }}
          </span>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="1">
          {{ formatTime(schedule.createdAt) }}
        </el-descriptions-item>

        <el-descriptions-item label="宠物姓名" :span="1">
          <strong>{{ schedule.petInfo.name }}</strong>
        </el-descriptions-item>
        <el-descriptions-item label="种类/品种" :span="1">
          {{ petSpeciesLabel(schedule.petInfo.species) }} · {{ schedule.petInfo.breed }}
        </el-descriptions-item>
        <el-descriptions-item label="年龄/性别" :span="1">
          {{ schedule.petInfo.age }}{{ schedule.petInfo.ageUnit === 'year' ? '岁' : '月' }}
          · {{ petGenderLabel(schedule.petInfo.gender) }}
        </el-descriptions-item>
        <el-descriptions-item label="体重" :span="1">{{ schedule.petInfo.weight }} kg</el-descriptions-item>
        <el-descriptions-item label="主人姓名" :span="1">{{ schedule.petInfo.ownerName }}</el-descriptions-item>
        <el-descriptions-item label="联系电话" :span="1">{{ schedule.petInfo.ownerPhone }}</el-descriptions-item>

        <el-descriptions-item label="手术类型" :span="1">{{ schedule.surgeryTypeName }}</el-descriptions-item>
        <el-descriptions-item label="手术台" :span="1">{{ schedule.operatingTableName }}</el-descriptions-item>
        <el-descriptions-item label="预计时长" :span="1">{{ schedule.estimatedDuration }} 分钟</el-descriptions-item>

        <el-descriptions-item label="手术日期" :span="1">{{ schedule.scheduledDate }}</el-descriptions-item>
        <el-descriptions-item label="手术时段" :span="1">
          {{ schedule.startTime }} - {{ schedule.endTime }}
        </el-descriptions-item>
        <el-descriptions-item label="签到截止" :span="1">
          <span :class="{ 'overdue-text': isOverdue }">
            {{ formatTime(schedule.checkInDeadline) }}
          </span>
          <el-tag
            v-if="schedule.status === 'scheduled' && isOverdue"
            type="danger"
            size="small"
            style="margin-left: 6px"
          >已超时</el-tag>
        </el-descriptions-item>

        <el-descriptions-item label="主刀医生" :span="1">{{ schedule.surgeonName }}</el-descriptions-item>
        <el-descriptions-item label="麻醉医师" :span="1">
          {{ schedule.anesthesiologistName || '未指派' }}
        </el-descriptions-item>
        <el-descriptions-item label="是否候补转来" :span="1">
          {{ schedule.isFromWaitlist ? '是' : '否' }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="card-section" style="padding: 16px; margin-top: 20px">
        <h4 class="section-title" style="margin: 0 0 12px 0; font-size: 14px">临床信息</h4>
        <el-descriptions :column="2" size="default">
          <el-descriptions-item label="主诉">
            {{ schedule.chiefComplaint || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="初步诊断">
            {{ schedule.preliminaryDiagnosis || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="手术方案" :span="2">
            {{ schedule.surgicalPlan || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">
            {{ schedule.notes || '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <el-row :gutter="20" style="margin-top: 20px">
        <el-col :span="12">
          <div class="card-section" style="padding: 16px; height: 100%">
            <h4 class="section-title" style="margin: 0 0 16px 0; font-size: 14px">
              审批流程
            </h4>
            <div class="approval-flow">
              <div
                v-for="(node, idx) in approvalNodes"
                :key="node.key"
                class="flow-node"
              >
                <div class="flow-node-left">
                  <div
                    class="flow-dot"
                    :class="getFlowDotClass(node.status)"
                  >
                    <el-icon v-if="node.status === 'approved'"><Check /></el-icon>
                    <el-icon v-else-if="node.status === 'rejected'"><Close /></el-icon>
                    <span v-else-if="node.status === 'current'">{{ idx + 1 }}</span>
                    <span v-else>{{ idx + 1 }}</span>
                  </div>
                </div>
                <div class="flow-node-right">
                  <div class="flow-node-title">
                    {{ node.label }}
                    <el-tag
                      v-if="node.status === 'approved'"
                      type="success"
                      size="small"
                      effect="light"
                      style="margin-left: 8px"
                    >已通过</el-tag>
                    <el-tag
                      v-else-if="node.status === 'rejected'"
                      type="danger"
                      size="small"
                      effect="dark"
                      style="margin-left: 8px"
                    >已驳回</el-tag>
                    <el-tag
                      v-else-if="node.status === 'current'"
                      type="warning"
                      size="small"
                      effect="dark"
                      style="margin-left: 8px"
                    >待审批</el-tag>
                    <el-tag
                      v-else
                      size="small"
                      effect="plain"
                      style="margin-left: 8px"
                    >待进行</el-tag>
                  </div>
                  <template v-if="node.record">
                    <div class="flow-node-approver">
                      审批人：{{ node.record.approverName }}
                      · {{ formatTime(node.record.timestamp) }}
                    </div>
                    <div v-if="node.record.comment" class="flow-node-comment">
                      意见：{{ node.record.comment }}
                    </div>
                  </template>
                </div>
                <div
                  v-if="idx < approvalNodes.length - 1"
                  class="flow-line"
                  :class="{ 'flow-line-done': node.status === 'approved' }"
                />
              </div>
            </div>
          </div>
        </el-col>

        <el-col :span="12">
          <div class="card-section" style="padding: 16px; height: 100%">
            <h4 class="section-title" style="margin: 0 0 16px 0; font-size: 14px">
              手术时间线
            </h4>
            <div class="timeline-container">
              <div class="timeline-item">
                <div class="timeline-dot" :class="schedule.createdAt ? 'timeline-dot-success' : 'timeline-dot-waiting'" />
                <div>
                  <div class="timeline-title">创建排期</div>
                  <div class="timeline-time">{{ formatTime(schedule.createdAt) }}</div>
                </div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :class="schedule.status === 'scheduled' || schedule.status === 'checked_in' || schedule.status === 'in_progress' || schedule.status === 'completed' ? 'timeline-dot-success' : 'timeline-dot-waiting'" />
                <div>
                  <div class="timeline-title">审批完成</div>
                  <div class="timeline-time">{{ getApprovalTime() || '待完成' }}</div>
                </div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :class="schedule.actualCheckInTime ? 'timeline-dot-success' : (isOverdue ? 'timeline-dot-reject' : 'timeline-dot-current')" />
                <div>
                  <div class="timeline-title">
                    {{ schedule.actualCheckInTime ? '已签到' : (isOverdue ? '签到超时' : '待签到') }}
                  </div>
                  <div class="timeline-time">
                    {{ schedule.actualCheckInTime ? formatTime(schedule.actualCheckInTime) : `截止：${formatTime(schedule.checkInDeadline)}` }}
                  </div>
                </div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :class="schedule.actualStartTime ? 'timeline-dot-success' : 'timeline-dot-waiting'" />
                <div>
                  <div class="timeline-title">{{ schedule.actualStartTime ? '手术已开始' : '待开始手术' }}</div>
                  <div class="timeline-time">{{ schedule.actualStartTime ? formatTime(schedule.actualStartTime) : `计划：${schedule.startTime}` }}</div>
                </div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :class="schedule.actualEndTime ? 'timeline-dot-success' : 'timeline-dot-waiting'" />
                <div>
                  <div class="timeline-title">{{ schedule.actualEndTime ? '手术已完成' : '待完成' }}</div>
                  <div class="timeline-time">{{ schedule.actualEndTime ? formatTime(schedule.actualEndTime) : `计划：${schedule.endTime}` }}</div>
                </div>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>
    </div>

    <template #footer>
      <template v-if="schedule">
        <el-button v-if="schedule.status === 'scheduled'" type="warning" :icon="Clock" @click="onTimeout">
          手动超时释放
        </el-button>
        <el-button
          v-if="['scheduled', 'approved_by_director'].includes(schedule.status)"
          type="danger"
          :icon="Delete"
          @click="onCancel"
        >取消排期</el-button>
        <el-button
          v-if="schedule.status === 'scheduled'"
          type="success"
          :icon="Check"
          @click="emit('checkin', schedule.id)"
        >签到</el-button>
        <el-button
          v-if="schedule.status === 'checked_in'"
          type="primary"
          :icon="VideoPlay"
          @click="emit('start', schedule.id)"
        >开始手术</el-button>
        <el-button
          v-if="schedule.status === 'in_progress'"
          type="success"
          :icon="Finished"
          @click="emit('complete', schedule.id)"
        >完成手术</el-button>
        <el-button
          v-if="schedule.status === 'completed' && !hasRecord"
          type="primary"
          :icon="Document"
          @click="goToRecord"
        >登记手术档案</el-button>
        <el-button
          v-if="!schedule.anesthesiaAssessment && schedule.status !== 'cancelled' && schedule.status !== 'timeout_released'"
          :icon="Monitor"
          @click="goToAnesthesia"
        >麻醉评估</el-button>
      </template>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { SurgerySchedule, ScheduleStatus, ApprovalNode, Pet, ApprovalRecord } from '@/types'
import { SCHEDULE_STATUS_LABELS, PET_SPECIES_LABELS, PET_GENDER_LABELS, APPROVAL_NODE_LABELS } from '@/types'
import { getApprovalNodeByStatus } from '@/utils/stateMachine'
import { Check, Close, Clock, Delete, VideoPlay, Finished, Document, Monitor } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { ElMessageBox, ElMessage } from 'element-plus'
import { surgeryRecordRepository } from '@/utils/storage'

const props = defineProps<{
  modelValue: boolean
  schedule: SurgerySchedule | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'checkin', id: string): void
  (e: 'start', id: string): void
  (e: 'complete', id: string): void
  (e: 'cancel', schedule: SurgerySchedule): void
  (e: 'timeout', id: string): void
  (e: 'updated'): void
}>()

const router = useRouter()

const isOverdue = computed(() => {
  if (!props.schedule?.checkInDeadline) return false
  return dayjs().isAfter(dayjs(props.schedule.checkInDeadline))
})

const hasRecord = computed(() => {
  if (!props.schedule) return false
  return !!surgeryRecordRepository.findByScheduleId(props.schedule.id)
})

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

function petSpeciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }
function petGenderLabel(g: Pet['gender']) { return PET_GENDER_LABELS[g] }

function priorityLabel(p: string) {
  return { normal: '普通', urgent: '加急', emergency: '急诊' }[p] || p
}

function formatTime(iso?: string) {
  if (!iso) return '-'
  return dayjs(iso).format('YYYY-MM-DD HH:mm')
}

interface FlowNode {
  key: ApprovalNode
  label: string
  status: 'pending' | 'current' | 'approved' | 'rejected'
  record?: ApprovalRecord
}

const approvalNodes = computed<FlowNode[]>(() => {
  if (!props.schedule) return []
  const s = props.schedule
  const currentApprovalNode = getApprovalNodeByStatus(s.status)
  const rejectedNode = getRejectedNodeByStatus(s.status)
  const nodes: ApprovalNode[] = ['surgeon', 'anesthesiologist', 'director']

  return nodes.map(node => {
    const approvedRecord = s.approvals.find(a => a.node === node && a.action === 'approve')
    const rejectedRecord = s.approvals.filter(a => a.node === node && a.action === 'reject').sort(
      (a, b) => b.timestamp.localeCompare(a.timestamp)
    )[0]

    let status: FlowNode['status'] = 'pending'
    const record = approvedRecord || rejectedRecord

    if (approvedRecord) {
      status = 'approved'
    } else if (rejectedNode === node && rejectedRecord) {
      status = 'rejected'
    } else if (currentApprovalNode === node) {
      status = 'current'
    }

    if (['scheduled', 'checked_in', 'in_progress', 'completed'].includes(s.status)) {
      status = 'approved'
    }
    if (s.status === 'cancelled' || s.status === 'timeout_released') {
      status = approvedRecord ? 'approved' : 'pending'
    }

    return {
      key: node,
      label: APPROVAL_NODE_LABELS[node],
      status,
      record
    }
  })
})

function getRejectedNodeByStatus(status: ScheduleStatus): ApprovalNode | null {
  switch (status) {
    case 'rejected_surgeon':
      return 'surgeon'
    case 'rejected_anesthesiologist':
      return 'anesthesiologist'
    case 'rejected_director':
      return 'director'
    default:
      return null
  }
}

function getFlowDotClass(status: FlowNode['status']) {
  return {
    'flow-dot-approved': status === 'approved',
    'flow-dot-rejected': status === 'rejected',
    'flow-dot-current': status === 'current',
    'flow-dot-pending': status === 'pending'
  }
}

function getApprovalTime() {
  if (!props.schedule) return ''
  const directorApproval = props.schedule.approvals.find(
    a => a.node === 'director' && a.action === 'approve'
  )
  return directorApproval ? formatTime(directorApproval.timestamp) : ''
}

async function onCancel() {
  if (!props.schedule) return
  emit('cancel', props.schedule)
}

async function onTimeout() {
  if (!props.schedule) return
  try {
    await ElMessageBox.confirm(
      `确认手动释放排期 ${props.schedule.scheduleNo}？将触发候补自动补位。`,
      '手动超时释放',
      { type: 'warning' }
    )
    emit('timeout', props.schedule.id)
    ElMessage.success('已释放')
  } catch { /* cancelled */ }
}

function goToRecord() {
  if (!props.schedule) return
  emit('update:modelValue', false)
  router.push({ path: '/record/new', query: { scheduleId: props.schedule.id } })
}

function goToAnesthesia() {
  if (!props.schedule) return
  emit('update:modelValue', false)
  router.push({ path: `/record/anesthesia/${props.schedule.id}` })
}
</script>

<style scoped>
.detail-container {
  padding: 4px;
}

.overdue-text {
  color: #f56c6c;
  font-weight: 500;
}

.approval-flow {
  position: relative;
}

.flow-node {
  display: flex;
  gap: 12px;
  padding-bottom: 8px;
  position: relative;
  min-height: 56px;
}

.flow-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  flex-shrink: 0;
  margin-top: 2px;
  border: 2px solid #dcdfe6;
  background: #fff;
  color: #909399;
}

.flow-dot-approved {
  background: #67c23a;
  border-color: #67c23a;
  color: #fff;
}

.flow-dot-rejected {
  background: #f56c6c;
  border-color: #f56c6c;
  color: #fff;
}

.flow-dot-current {
  background: #e6a23c;
  border-color: #e6a23c;
  color: #fff;
  box-shadow: 0 0 0 4px rgba(230, 162, 60, 0.15);
}

.flow-node-right {
  flex: 1;
  padding-bottom: 16px;
  border-left: 2px solid #ebeef5;
  margin-left: -8px;
  padding-left: 20px;
}

.flow-node:last-child .flow-node-right {
  border-left: none;
}

.flow-node-title {
  font-weight: 500;
  font-size: 14px;
}

.flow-node-approver {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.flow-node-comment {
  font-size: 12px;
  color: #606266;
  margin-top: 4px;
  padding: 6px 10px;
  background: #f5f7fa;
  border-radius: 4px;
  border-left: 2px solid #e6a23c;
}

.timeline-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.timeline-time {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}
</style>
