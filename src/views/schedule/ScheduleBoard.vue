<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><Calendar /></el-icon>
          手术排台看板
        </h2>
        <p style="color: #909399; margin-top: 6px">查看各手术台当日排期状态，进行签到、开始、完成等操作</p>
      </div>
      <div style="display: flex; gap: 12px">
        <el-date-picker
          v-model="selectedDate"
          type="date"
          format="YYYY年MM月DD日"
          value-format="YYYY-MM-DD"
          :editable="false"
          size="large"
        />
        <el-button type="primary" size="large" :icon="Plus" @click="showScheduleDialog()">
          新建排期
        </el-button>
      </div>
    </div>

    <div class="card-section">
      <div style="display: flex; gap: 24px; margin-bottom: 20px; flex-wrap: wrap">
        <div v-for="stat in statistics" :key="stat.label" class="stat-item">
          <div class="stat-value" :style="{ color: stat.color }">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>

      <el-tabs v-model="activeTab" class="board-tabs">
        <el-tab-pane name="board">
          <template #label>
            <el-icon><Grid /></el-icon>看板视图
          </template>
          <el-row :gutter="16">
            <el-col
              v-for="table in activeTables"
              :key="table.id"
              :xl="6"
              :lg="8"
              :md="12"
              :sm="12"
              :xs="24"
            >
              <div class="table-column">
                <div class="table-header" :class="{ 'table-maintenance': table.status === 'maintenance' }">
                  <div style="font-weight: 600; font-size: 15px">{{ table.name }}</div>
                  <el-tag size="small" :type="tableStatusType(table.status)">
                    {{ tableStatusLabel(table.status) }}
                  </el-tag>
                </div>
                <div class="table-code">{{ table.code }} | {{ table.location }}</div>
                <div class="table-equipment">
                  <el-tag
                    v-for="eq in table.equipment.slice(0, 3)"
                    :key="eq"
                    size="small"
                    effect="plain"
                    style="margin-bottom: 4px"
                  >
                    {{ eq }}
                  </el-tag>
                  <el-tag v-if="table.equipment.length > 3" size="small" effect="plain">
                    +{{ table.equipment.length - 3 }}
                  </el-tag>
                </div>
                <div class="schedule-list">
                  <template v-if="getTableSchedules(table.id).length === 0">
                    <el-empty description="暂无排期" :image-size="60" />
                  </template>
                  <div
                    v-for="s in getTableSchedules(table.id)"
                    :key="s.id"
                    class="surgery-card"
                    :class="getCardClass(s)"
                    @click="showScheduleDetail(s)"
                  >
                    <div class="card-time">{{ s.startTime }} - {{ s.endTime }}</div>
                    <div class="card-title-row">
                      <span class="card-pet">{{ s.petInfo.name }}</span>
                      <el-tag
                        v-if="s.priority === 'emergency'"
                        size="small"
                        type="danger"
                        effect="dark"
                      >急诊</el-tag>
                      <el-tag
                        v-else-if="s.priority === 'urgent'"
                        size="small"
                        type="warning"
                        effect="dark"
                      >加急</el-tag>
                    </div>
                    <div class="card-surgery">{{ s.surgeryTypeName }}</div>
                    <div class="card-info-row">
                      <span class="card-info">👨‍⚕️ {{ s.surgeonName }}</span>
                    </div>
                    <div style="margin-top: 8px">
                      <el-tag :type="statusTagType(s.status)" size="small" effect="light">
                        {{ statusLabel(s.status) }}
                      </el-tag>
                      <el-tag
                        v-if="s.status === 'scheduled' && isOverdue(s)"
                        type="danger"
                        size="small"
                        effect="dark"
                        style="margin-left: 4px"
                      >即将超时</el-tag>
                    </div>
                    <div class="card-actions" v-if="canShowActions(s)">
                      <el-button
                        v-if="s.status === 'scheduled'"
                        size="small"
                        type="success"
                        :icon="Check"
                        @click.stop="handleCheckIn(s.id)"
                      >签到</el-button>
                      <el-button
                        v-if="s.status === 'scheduled'"
                        size="small"
                        type="warning"
                        :icon="Close"
                        @click.stop="handleCancel(s)"
                      >取消</el-button>
                      <el-button
                        v-if="s.status === 'checked_in'"
                        size="small"
                        type="primary"
                        :icon="VideoPlay"
                        @click.stop="handleStart(s.id)"
                      >开始</el-button>
                      <el-button
                        v-if="s.status === 'in_progress'"
                        size="small"
                        type="success"
                        :icon="Finished"
                        @click.stop="handleComplete(s.id)"
                      >完成</el-button>
                    </div>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>
        </el-tab-pane>

        <el-tab-pane name="list">
          <template #label>
            <el-icon><List /></el-icon>列表视图
          </template>
          <el-table :data="daySchedules" border stripe style="width: 100%" :row-class-name="getRowClass">
            <el-table-column prop="scheduleNo" label="排期编号" width="180" fixed />
            <el-table-column label="宠物信息" width="160">
              <template #default="{ row }">
                <div style="font-weight: 500">{{ row.petInfo.name }}</div>
                <div style="font-size: 12px; color: #909399">
                  {{ petSpeciesLabel(row.petInfo.species) }} · {{ row.petInfo.breed }}
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="surgeryTypeName" label="手术类型" width="160" />
            <el-table-column prop="operatingTableName" label="手术台" width="120" />
            <el-table-column label="排期时间" width="160">
              <template #default="{ row }">
                {{ row.startTime }} - {{ row.endTime }}
              </template>
            </el-table-column>
            <el-table-column prop="surgeonName" label="主刀医生" width="110" />
            <el-table-column label="优先级" width="80" align="center">
              <template #default="{ row }">
                <span :class="`priority-${row.priority}`">
                  {{ priorityLabel(row.priority) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="120">
              <template #default="{ row }">
                <el-tag :type="statusTagType(row.status)" effect="light">
                  {{ statusLabel(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="260" fixed="right">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="showScheduleDetail(row)">详情</el-button>
                <el-button
                  v-if="row.status === 'scheduled'"
                  size="small"
                  link
                  type="success"
                  @click="handleCheckIn(row.id)"
                >签到</el-button>
                <el-button
                  v-if="row.status === 'checked_in'"
                  size="small"
                  link
                  type="primary"
                  @click="handleStart(row.id)"
                >开始</el-button>
                <el-button
                  v-if="row.status === 'in_progress'"
                  size="small"
                  link
                  type="success"
                  @click="handleComplete(row.id)"
                >完成</el-button>
                <el-button
                  v-if="['scheduled', 'approved_by_director'].includes(row.status)"
                  size="small"
                  link
                  type="danger"
                  @click="handleCancel(row)"
                >取消</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <ScheduleDialog
      v-model="scheduleDialogVisible"
      :schedule="editingSchedule"
      :default-date="selectedDate"
      @saved="onScheduleSaved"
    />

    <ScheduleDetailDialog
      v-model="detailDialogVisible"
      :schedule="currentSchedule"
      @checkin="handleCheckIn"
      @start="handleStart"
      @complete="handleComplete"
      @cancel="handleCancel"
      @timeout="handleTimeout"
      @updated="scheduleStore.loadAll()"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useScheduleStore } from '@/stores/scheduleStore'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Check, Close, VideoPlay, Finished } from '@element-plus/icons-vue'
import type { SurgerySchedule, ScheduleStatus, Pet } from '@/types'
import { SCHEDULE_STATUS_LABELS, PET_SPECIES_LABELS } from '@/types'
import dayjs from 'dayjs'
import ScheduleDialog from './components/ScheduleDialog.vue'
import ScheduleDetailDialog from './components/ScheduleDetailDialog.vue'

const scheduleStore = useScheduleStore()

const selectedDate = ref(dayjs().format('YYYY-MM-DD'))
const activeTab = ref('board')
const scheduleDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const editingSchedule = ref<SurgerySchedule | null>(null)
const currentSchedule = ref<SurgerySchedule | null>(null)

const activeTables = computed(() => scheduleStore.activeTables)

const daySchedules = computed(() =>
  scheduleStore.schedules
    .filter(s => s.scheduledDate === selectedDate.value)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
)

const statistics = computed(() => {
  const list = daySchedules.value
  return [
    { label: '总排期数', value: list.length, color: '#409EFF' },
    { label: '待签到', value: list.filter(s => s.status === 'scheduled').length, color: '#E6A23C' },
    { label: '已签到/进行中', value: list.filter(s => ['checked_in', 'in_progress'].includes(s.status)).length, color: '#67C23A' },
    { label: '已完成', value: list.filter(s => s.status === 'completed').length, color: '#909399' },
    { label: '已取消/超时', value: list.filter(s => ['cancelled', 'timeout_released'].includes(s.status)).length, color: '#F56C6C' },
    { label: '待审批', value: list.filter(s => s.status.startsWith('pending') || s.status.startsWith('approved_by_') || s.status.startsWith('rejected_')).length, color: '#9B59B6' }
  ]
})

function getTableSchedules(tableId: string): SurgerySchedule[] {
  return scheduleStore.getSchedulesByTableAndDate(tableId, selectedDate.value)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
}

function getCardClass(s: SurgerySchedule) {
  return `surgery-card-${s.priority}`
}

function canShowActions(s: SurgerySchedule) {
  return ['scheduled', 'checked_in', 'in_progress'].includes(s.status)
}

function isOverdue(s: SurgerySchedule) {
  if (!s.checkInDeadline) return false
  return dayjs().isAfter(dayjs(s.checkInDeadline).subtract(10, 'minute'))
}

function tableStatusType(status: string) {
  const map: Record<string, string> = { active: 'success', maintenance: 'warning', disabled: 'info' }
  return map[status] as any
}

function tableStatusLabel(status: string) {
  const map: Record<string, string> = { active: '使用中', maintenance: '维护中', disabled: '停用' }
  return map[status]
}

function statusLabel(status: ScheduleStatus) {
  return SCHEDULE_STATUS_LABELS[status] || status
}

function statusTagType(status: ScheduleStatus): any {
  if (status.startsWith('rejected')) return 'danger'
  if (status.startsWith('approved_by')) return 'primary'
  if (status === 'pending_approval') return 'warning'
  if (status === 'scheduled') return 'success'
  if (status === 'checked_in') return 'primary'
  if (status === 'in_progress') return 'success'
  if (status === 'completed') return 'info'
  if (status === 'cancelled') return 'danger'
  if (status === 'timeout_released') return 'warning'
  return ''
}

function petSpeciesLabel(species: Pet['species']) {
  return PET_SPECIES_LABELS[species]
}

function priorityLabel(p: string) {
  return { normal: '普通', urgent: '加急', emergency: '急诊' }[p] || p
}

function getRowClass({ row }: { row: SurgerySchedule }) {
  if (row.priority === 'emergency') return 'emergency-row'
  if (row.priority === 'urgent') return 'urgent-row'
  return ''
}

function showScheduleDialog(s?: SurgerySchedule) {
  editingSchedule.value = s || null
  scheduleDialogVisible.value = true
}

function onScheduleSaved() {
  scheduleStore.loadAll()
  scheduleDialogVisible.value = false
  ElMessage.success('保存成功')
}

function showScheduleDetail(s: SurgerySchedule) {
  currentSchedule.value = s
  detailDialogVisible.value = true
}

function handleCheckIn(id: string) {
  const r = scheduleStore.checkIn(id)
  if (r) ElMessage.success('签到成功')
  else ElMessage.error('签到失败：当前状态不允许签到')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}

function handleStart(id: string) {
  const r = scheduleStore.startSurgery(id)
  if (r) ElMessage.success('手术已开始')
  else ElMessage.error('操作失败')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}

function handleComplete(id: string) {
  const r = scheduleStore.completeSurgery(id)
  if (r) ElMessage.success('手术已完成')
  else ElMessage.error('操作失败')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}

async function handleCancel(s: SurgerySchedule) {
  try {
    const { value: reason } = await ElMessageBox.prompt(
      `确定取消排期 ${s.scheduleNo} 吗？`,
      '取消排期',
      {
        confirmButtonText: '确认取消',
        cancelButtonText: '再想想',
        inputPlaceholder: '请输入取消原因',
        type: 'warning'
      }
    )
    const r = scheduleStore.cancelSchedule(s.id, reason)
    if (r) {
      ElMessage.success('已取消排期，候补队列将自动补位')
    } else {
      ElMessage.error('取消失败')
    }
  } catch { /* cancelled */ }
  if (currentSchedule.value?.id === s.id) {
    currentSchedule.value = scheduleStore.schedules.find(x => x.id === s.id) || null
  }
}

function handleTimeout(id: string) {
  const r = scheduleStore.timeoutRelease(id)
  if (r) ElMessage.success('已手动释放超时排期，候补队列将自动补位')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
}
</script>

<style scoped>
.stat-item {
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e7ed 100%);
  border-radius: 8px;
  padding: 16px 24px;
  min-width: 130px;
  text-align: center;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: #606266;
  margin-top: 4px;
}

.board-tabs {
  margin-top: 0;
}

.table-column {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 16px;
  height: calc(100vh - 420px);
  min-height: 400px;
  display: flex;
  flex-direction: column;
}

.table-header {
  background: linear-gradient(135deg, #ecf5ff 0%, #d9ecff 100%);
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #d9ecff;
}

.table-header.table-maintenance {
  background: linear-gradient(135deg, #fdf6ec 0%, #faecd8 100%);
}

.table-code {
  padding: 8px 16px;
  font-size: 12px;
  color: #909399;
  border-bottom: 1px dashed #ebeef5;
}

.table-equipment {
  padding: 8px 12px;
  border-bottom: 1px dashed #ebeef5;
}

.schedule-list {
  padding: 12px;
  overflow-y: auto;
  flex: 1;
}

.card-time {
  font-size: 13px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 6px;
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.card-pet {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.card-surgery {
  font-size: 13px;
  color: #606266;
  margin-bottom: 4px;
}

.card-info-row {
  margin-top: 4px;
}

.card-info {
  font-size: 12px;
  color: #909399;
}

.card-actions {
  display: flex;
  gap: 6px;
  margin-top: 10px;
  flex-wrap: wrap;
}

:deep(.emergency-row) {
  background-color: #fef0f0 !important;
}

:deep(.urgent-row) {
  background-color: #fdf6ec !important;
}
</style>
