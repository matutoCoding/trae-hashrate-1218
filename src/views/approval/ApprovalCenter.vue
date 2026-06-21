<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><Stamp /></el-icon>
          多级审批中心
        </h2>
        <p style="color: #909399; margin-top: 6px">
          当前身份：
          <el-tag :type="roleTagType" effect="dark" size="small" style="margin: 0 4px">
            {{ currentRoleLabel }}
          </el-tag>
          待您审批 <strong style="color: #f56c6c">{{ myPendingCount }}</strong> 条
        </p>
      </div>
      <div style="display: flex; gap: 12px">
        <el-select
          v-model="currentNode"
          placeholder="切换审批视图"
          style="width: 180px"
          size="large"
        >
          <el-option value="all" label="全部审批视图" />
          <el-option value="surgeon" label="主刀医生审批" />
          <el-option value="anesthesiologist" label="麻醉医师审批" />
          <el-option value="director" label="科室主任审批" />
        </el-select>
      </div>
    </div>

    <el-row :gutter="16" style="margin-bottom: 20px">
      <el-col
        v-for="card in approvalCards"
        :key="card.node"
        :span="8"
      >
        <el-card shadow="hover" class="approval-summary-card" :class="card.class">
          <div class="card-header">
            <div class="card-icon">
              <el-icon :size="28"><component :is="card.icon" /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-title">{{ card.title }}</div>
              <div class="card-desc">{{ card.desc }}</div>
            </div>
          </div>
          <div class="card-stats">
            <div>
              <div class="stat-num">{{ card.pending }}</div>
              <div class="stat-label">待审批</div>
            </div>
            <div>
              <div class="stat-num approved">{{ card.approved }}</div>
              <div class="stat-label">已通过</div>
            </div>
            <div>
              <div class="stat-num rejected">{{ card.rejected }}</div>
              <div class="stat-label">已驳回</div>
            </div>
          </div>
          <div v-if="card.isMyTurn" class="card-badge">待我审批</div>
        </el-card>
      </el-col>
    </el-row>

    <el-tabs v-model="activeTab" class="approval-tabs">
      <el-tab-pane name="pending">
        <template #label>
          <el-icon><Clock /></el-icon>
          待我审批
          <el-badge v-if="myPendingCount > 0" :value="myPendingCount" class="tab-badge" />
        </template>
        <ApprovalTable
          :list="myPendingList"
          :current-role="currentRole"
          :can-approve="true"
          :can-edit="true"
          @approve="handleApprove"
          @reject="handleReject"
          @view-detail="showDetail"
          @edit="handleEdit"
        />
      </el-tab-pane>

      <el-tab-pane name="all-pending">
        <template #label>
          <el-icon><List /></el-icon>
          全部待审批
        </template>
        <ApprovalTable
          :list="allPendingList"
          :current-role="currentRole"
          :can-approve="false"
          @view-detail="showDetail"
        />
      </el-tab-pane>

      <el-tab-pane name="approved">
        <template #label>
          <el-icon><CircleCheck /></el-icon>
          已通过
        </template>
        <ApprovalTable
          :list="approvedList"
          :current-role="currentRole"
          :can-approve="false"
          @view-detail="showDetail"
        />
      </el-tab-pane>

      <el-tab-pane name="rejected">
        <template #label>
          <el-icon><CircleClose /></el-icon>
          已驳回
        </template>
        <ApprovalTable
          :list="rejectedList"
          :current-role="currentRole"
          :can-approve="isRejectedAtMyNode"
          :can-edit="isRejectedAtMyNode"
          @approve="handleApprove"
          @reject="handleReject"
          @view-detail="showDetail"
          @edit="handleEdit"
        />
      </el-tab-pane>
    </el-tabs>

    <ScheduleDetailDialog
      v-model="detailVisible"
      :schedule="currentSchedule"
      @checkin="handleCheckIn"
      @start="handleStart"
      @complete="handleComplete"
      @cancel="handleCancelSchedule"
      @timeout="handleTimeout"
      @updated="scheduleStore.loadAll()"
    />

    <ScheduleDialog
      v-model="editDialogVisible"
      :schedule="editingSchedule"
      @saved="onScheduleEdited"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAppStore } from '@/stores/appStore'
import { useScheduleStore } from '@/stores/scheduleStore'
import type { SurgerySchedule, ApprovalNode, User as UserType } from '@/types'
import { APPROVAL_NODE_LABELS } from '@/types'
import { approveSchedule, rejectSchedule, getPendingStatusesByNode } from '@/utils/stateMachine'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Stamp, Clock, List, CircleCheck, CircleClose, User as UserIcon, OfficeBuilding
} from '@element-plus/icons-vue'
import ApprovalTable from './components/ApprovalTable.vue'
import ScheduleDetailDialog from '../schedule/components/ScheduleDetailDialog.vue'
import ScheduleDialog from '../schedule/components/ScheduleDialog.vue'

const appStore = useAppStore()
const scheduleStore = useScheduleStore()

const activeTab = ref('pending')
const currentNode = ref('all')
const detailVisible = ref(false)
const editDialogVisible = ref(false)
const currentSchedule = ref<SurgerySchedule | null>(null)
const editingSchedule = ref<SurgerySchedule | null>(null)

const currentUser = computed<UserType | null>(() => appStore.currentUser)
const currentRole = computed(() => currentUser.value?.role || 'admin')

const currentRoleLabel = computed(() => {
  const map: Record<string, string> = {
    surgeon: '主刀医生',
    anesthesiologist: '麻醉医师',
    director: '科室主任',
    receptionist: '前台接待',
    admin: '系统管理员'
  }
  return map[currentRole.value] || currentRole.value
})

const roleTagType = computed(() => {
  const map: Record<string, string> = {
    surgeon: 'primary',
    anesthesiologist: 'success',
    director: 'danger',
    receptionist: 'warning',
    admin: 'info'
  }
  return map[currentRole.value] as any || 'info'
})

const nodeByRole: Record<string, ApprovalNode | null> = {
  surgeon: 'surgeon',
  anesthesiologist: 'anesthesiologist',
  director: 'director',
  receptionist: null,
  admin: null
}

const myApprovalNode = computed<ApprovalNode | null>(() => nodeByRole[currentRole.value])

const pendingStatusByNode: Record<ApprovalNode, string[]> = {
  surgeon: getPendingStatusesByNode('surgeon'),
  anesthesiologist: getPendingStatusesByNode('anesthesiologist'),
  director: getPendingStatusesByNode('director')
}

const myPendingList = computed(() => {
  if (!myApprovalNode.value) return []
  const statuses = pendingStatusByNode[myApprovalNode.value]
  return scheduleStore.schedules.filter(s => statuses.includes(s.status))
    .sort((a, b) => {
      const pOrder = { emergency: 0, urgent: 1, normal: 2 }
      if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority]
      return a.createdAt.localeCompare(b.createdAt)
    })
})

const myPendingCount = computed(() => myPendingList.value.length)

const allPendingList = computed(() => {
  return scheduleStore.schedules.filter(s =>
    s.status.startsWith('pending') ||
    s.status.startsWith('approved_by_') ||
    s.status.startsWith('rejected_')
  ).sort((a, b) => {
    const pOrder = { emergency: 0, urgent: 1, normal: 2 }
    if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority]
    return a.createdAt.localeCompare(b.createdAt)
  })
})

const approvedList = computed(() => {
  return scheduleStore.schedules
    .filter(s => ['scheduled', 'checked_in', 'in_progress', 'completed'].includes(s.status))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})

const rejectedList = computed(() => {
  return scheduleStore.schedules
    .filter(s => s.status.startsWith('rejected_'))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})

const isRejectedAtMyNode = computed(() => {
  if (!myApprovalNode.value) return false
  const rejectedMap: Record<ApprovalNode, string> = {
    surgeon: 'rejected_surgeon',
    anesthesiologist: 'rejected_anesthesiologist',
    director: 'rejected_director'
  }
  return true
})

const approvalCards = computed(() => {
  const allSchedules = scheduleStore.schedules
  return [
    {
      node: 'surgeon' as ApprovalNode,
      title: '主刀医生审批',
      desc: '审核手术适应症与方案',
      icon: UserIcon,
      class: 'card-surgeon',
      pending: allSchedules.filter(s => pendingStatusByNode.surgeon.includes(s.status)).length,
      approved: allSchedules.filter(s => ['approved_by_surgeon', 'approved_by_anesthesiologist', 'approved_by_director', 'scheduled', 'checked_in', 'in_progress', 'completed'].includes(s.status)).length,
      rejected: allSchedules.filter(s => s.status === 'rejected_surgeon').length,
      isMyTurn: myApprovalNode.value === 'surgeon'
    },
    {
      node: 'anesthesiologist' as ApprovalNode,
      title: '麻醉医师审批',
      desc: '评估麻醉风险与方案',
      icon: Stamp,
      class: 'card-anesthesiologist',
      pending: allSchedules.filter(s => pendingStatusByNode.anesthesiologist.includes(s.status)).length,
      approved: allSchedules.filter(s => ['approved_by_anesthesiologist', 'approved_by_director', 'scheduled', 'checked_in', 'in_progress', 'completed'].includes(s.status)).length,
      rejected: allSchedules.filter(s => s.status === 'rejected_anesthesiologist').length,
      isMyTurn: myApprovalNode.value === 'anesthesiologist'
    },
    {
      node: 'director' as ApprovalNode,
      title: '科室主任审批',
      desc: '最终排期确认',
      icon: OfficeBuilding,
      class: 'card-director',
      pending: allSchedules.filter(s => pendingStatusByNode.director.includes(s.status)).length,
      approved: allSchedules.filter(s => ['approved_by_director', 'scheduled', 'checked_in', 'in_progress', 'completed'].includes(s.status)).length,
      rejected: allSchedules.filter(s => s.status === 'rejected_director').length,
      isMyTurn: myApprovalNode.value === 'director'
    }
  ]
})

function showDetail(s: SurgerySchedule) {
  currentSchedule.value = s
  detailVisible.value = true
}

function handleEdit(s: SurgerySchedule) {
  editingSchedule.value = s
  editDialogVisible.value = true
}

function onScheduleEdited() {
  scheduleStore.loadAll()
  editDialogVisible.value = false
  ElMessage.success('已更新，重新进入审批流程')
}

async function handleApprove(s: SurgerySchedule) {
  if (!myApprovalNode.value || !currentUser.value) {
    ElMessage.warning('当前身份无法审批')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确认通过排期 ${s.scheduleNo} 的${APPROVAL_NODE_LABELS[myApprovalNode.value]}审批？`,
      '审批确认',
      { confirmButtonText: '通过审批', cancelButtonText: '再想想', type: 'success' }
    )
    const r = approveSchedule(s, currentUser.value, myApprovalNode.value)
    if (r) {
      ElMessage.success(`已通过${APPROVAL_NODE_LABELS[myApprovalNode.value]}审批`)
      scheduleStore.loadAll()
      if (currentSchedule.value?.id === s.id) {
        currentSchedule.value = scheduleStore.schedules.find(x => x.id === s.id) || null
      }
    } else {
      ElMessage.error('当前状态不允许审批通过')
    }
  } catch { /* cancelled */ }
}

async function handleReject(s: SurgerySchedule) {
  if (!myApprovalNode.value || !currentUser.value) {
    ElMessage.warning('当前身份无法审批')
    return
  }
  try {
    const { value: comment } = await ElMessageBox.prompt(
      `驳回排期 ${s.scheduleNo} 的${APPROVAL_NODE_LABELS[myApprovalNode.value]}审批？`,
      '驳回审批',
      { confirmButtonText: '确认驳回', cancelButtonText: '取消', inputPlaceholder: '请填写驳回原因（必填）', type: 'warning', inputValidator: (v: string) => !!v?.trim() || '请填写驳回原因' }
    )
    const r = rejectSchedule(s, currentUser.value, myApprovalNode.value, comment.trim())
    if (r) {
      ElMessage.success(`已驳回，退回上一步修改`)
      scheduleStore.loadAll()
      if (currentSchedule.value?.id === s.id) {
        currentSchedule.value = scheduleStore.schedules.find(x => x.id === s.id) || null
      }
    } else {
      ElMessage.error('当前状态不允许驳回')
    }
  } catch { /* cancelled */ }
}

function handleCheckIn(id: string) {
  const r = scheduleStore.checkIn(id)
  if (r) ElMessage.success('签到成功')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}
function handleStart(id: string) {
  const r = scheduleStore.startSurgery(id)
  if (r) ElMessage.success('手术已开始')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}
function handleComplete(id: string) {
  const r = scheduleStore.completeSurgery(id)
  if (r) ElMessage.success('手术已完成')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}
async function handleCancelSchedule(s: SurgerySchedule) {
  try {
    const { value: reason } = await ElMessageBox.prompt(
      `取消排期 ${s.scheduleNo}？`,
      '取消确认',
      { type: 'warning', inputPlaceholder: '取消原因' }
    )
    const r = scheduleStore.cancelSchedule(s.id, reason)
    if (r) ElMessage.success('已取消')
  } catch { /* */ }
  if (currentSchedule.value?.id === s.id) {
    currentSchedule.value = scheduleStore.schedules.find(x => x.id === s.id) || null
  }
}
function handleTimeout(id: string) {
  const r = scheduleStore.timeoutRelease(id)
  if (r) ElMessage.success('已手动释放')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}
</script>

<style scoped>
.approval-summary-card {
  position: relative;
  overflow: hidden;
  transition: transform 0.2s;
}

.approval-summary-card:hover {
  transform: translateY(-3px);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}

.card-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #ecf5ff, #d9ecff);
  color: #409eff;
}

.card-surgeon .card-icon {
  background: linear-gradient(135deg, #ecf5ff, #d9ecff);
  color: #409eff;
}

.card-anesthesiologist .card-icon {
  background: linear-gradient(135deg, #f0f9eb, #e1f3d8);
  color: #67c23a;
}

.card-director .card-icon {
  background: linear-gradient(135deg, #fef0f0, #fde2e2);
  color: #f56c6c;
}

.card-info {
  flex: 1;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.card-desc {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.card-stats {
  display: flex;
  justify-content: space-around;
  padding-top: 16px;
  border-top: 1px dashed #ebeef5;
}

.card-stats > div {
  text-align: center;
}

.stat-num {
  font-size: 28px;
  font-weight: 700;
  color: #409eff;
  line-height: 1.2;
}

.stat-num.approved {
  color: #67c23a;
}

.stat-num.rejected {
  color: #f56c6c;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.card-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: linear-gradient(135deg, #e6a23c, #f56c6c);
  color: #fff;
  font-size: 11px;
  padding: 3px 10px;
  border-radius: 10px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.tab-badge {
  margin-left: 6px !important;
}

.approval-tabs {
  background: #fff;
  border-radius: 8px;
  padding: 0 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.approval-tabs :deep(.el-tabs__header) {
  margin: 0;
}
</style>
