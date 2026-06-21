<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><List /></el-icon>
          排期管理
        </h2>
        <p style="color: #909399; margin-top: 6px">查看、搜索、编辑所有手术排期</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="showScheduleDialog()">
        新建排期
      </el-button>
    </div>

    <div class="card-section">
      <el-form :inline="true" :model="filters" label-width="80px">
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="filters.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 260px"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 160px">
            <el-option
              v-for="(label, value) in SCHEDULE_STATUS_LABELS"
              :key="value"
              :value="value"
              :label="label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="手术台">
          <el-select v-model="filters.tableId" placeholder="全部手术台" clearable style="width: 160px">
            <el-option
              v-for="t in tables"
              :key="t.id"
              :value="t.id"
              :label="t.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="filters.priority" placeholder="全部" clearable style="width: 120px">
            <el-option value="normal" label="普通" />
            <el-option value="urgent" label="加急" />
            <el-option value="emergency" label="急诊" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input
            v-model="filters.keyword"
            placeholder="宠物名/主人/编号"
            clearable
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="currentPage = 1">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="card-section">
      <el-table
        :data="pagedData"
        border
        stripe
        style="width: 100%"
        :row-class-name="getRowClass"
      >
        <el-table-column prop="scheduleNo" label="排期编号" width="180" fixed />
        <el-table-column label="宠物信息" width="180">
          <template #default="{ row }">
            <div style="font-weight: 500">{{ row.petInfo.name }}</div>
            <div style="font-size: 12px; color: #909399">
              {{ petSpeciesLabel(row.petInfo.species) }} · {{ row.petInfo.breed }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="主人信息" width="160">
          <template #default="{ row }">
            <div>{{ row.petInfo.ownerName }}</div>
            <div style="font-size: 12px; color: #909399">{{ row.petInfo.ownerPhone }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="surgeryTypeName" label="手术类型" width="150" show-overflow-tooltip />
        <el-table-column label="手术日期" width="120">
          <template #default="{ row }">{{ row.scheduledDate }}</template>
        </el-table-column>
        <el-table-column label="时段" width="120">
          <template #default="{ row }">
            {{ row.startTime }}-{{ row.endTime }}
          </template>
        </el-table-column>
        <el-table-column prop="operatingTableName" label="手术台" width="110" />
        <el-table-column prop="surgeonName" label="主刀" width="90" />
        <el-table-column label="优先级" width="70" align="center">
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
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDetail(row)">详情</el-button>
            <el-button
              v-if="canEdit(row)"
              size="small"
              link
              type="primary"
              @click="showScheduleDialog(row)"
            >编辑</el-button>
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

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="filteredData.length"
        layout="total, sizes, prev, pager, next, jumper"
        background
        style="margin-top: 20px; justify-content: flex-end"
      />
    </div>

    <ScheduleDialog
      v-model="scheduleDialogVisible"
      :schedule="editingSchedule"
      @saved="onSaved"
    />

    <ScheduleDetailDialog
      v-model="detailVisible"
      :schedule="currentSchedule"
      @checkin="handleCheckIn"
      @start="handleStart"
      @complete="handleComplete"
      @cancel="handleCancelRow"
      @timeout="handleTimeout"
      @updated="scheduleStore.loadAll()"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useScheduleStore } from '@/stores/scheduleStore'
import type { SurgerySchedule, ScheduleStatus, Pet } from '@/types'
import { SCHEDULE_STATUS_LABELS, PET_SPECIES_LABELS } from '@/types'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, List } from '@element-plus/icons-vue'
import ScheduleDialog from './components/ScheduleDialog.vue'
import ScheduleDetailDialog from './components/ScheduleDetailDialog.vue'

const scheduleStore = useScheduleStore()

const filters = reactive({
  dateRange: [] as string[],
  status: '' as ScheduleStatus | '',
  tableId: '',
  priority: '',
  keyword: ''
})

const currentPage = ref(1)
const pageSize = ref(20)
const scheduleDialogVisible = ref(false)
const detailVisible = ref(false)
const editingSchedule = ref<SurgerySchedule | null>(null)
const currentSchedule = ref<SurgerySchedule | null>(null)

const tables = computed(() => scheduleStore.activeTables)

const filteredData = computed(() => {
  let list = [...scheduleStore.schedules]
  if (filters.dateRange && filters.dateRange.length === 2) {
    list = list.filter(s => s.scheduledDate >= filters.dateRange![0] && s.scheduledDate <= filters.dateRange![1])
  }
  if (filters.status) {
    list = list.filter(s => s.status === filters.status)
  }
  if (filters.tableId) {
    list = list.filter(s => s.operatingTableId === filters.tableId)
  }
  if (filters.priority) {
    list = list.filter(s => s.priority === filters.priority)
  }
  if (filters.keyword) {
    const kw = filters.keyword.toLowerCase()
    list = list.filter(s =>
      s.scheduleNo.toLowerCase().includes(kw) ||
      s.petInfo.name.toLowerCase().includes(kw) ||
      s.petInfo.ownerName.toLowerCase().includes(kw) ||
      s.petInfo.ownerPhone.includes(kw)
    )
  }
  return list.sort((a, b) => {
    if (a.scheduledDate !== b.scheduledDate) return b.scheduledDate.localeCompare(a.scheduledDate)
    return b.createdAt.localeCompare(a.createdAt)
  })
})

const pagedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

function resetFilters() {
  filters.dateRange = []
  filters.status = ''
  filters.tableId = ''
  filters.priority = ''
  filters.keyword = ''
  currentPage.value = 1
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

function petSpeciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }

function priorityLabel(p: string) {
  return { normal: '普通', urgent: '加急', emergency: '急诊' }[p] || p
}

function getRowClass({ row }: { row: SurgerySchedule }) {
  if (row.priority === 'emergency') return 'emergency-row'
  if (row.priority === 'urgent') return 'urgent-row'
  return ''
}

function canEdit(s: SurgerySchedule) {
  return [
    'pending_approval',
    'approved_by_surgeon',
    'approved_by_anesthesiologist',
    'rejected_surgeon',
    'rejected_anesthesiologist',
    'rejected_director'
  ].includes(s.status)
}

function showScheduleDialog(s?: SurgerySchedule) {
  editingSchedule.value = s || null
  scheduleDialogVisible.value = true
}

function onSaved() {
  scheduleStore.loadAll()
  scheduleDialogVisible.value = false
  ElMessage.success('保存成功')
}

function showDetail(s: SurgerySchedule) {
  currentSchedule.value = s
  detailVisible.value = true
}

function handleCheckIn(id: string) {
  const r = scheduleStore.checkIn(id)
  if (r) {
    ElMessage.success('签到成功')
    if (currentSchedule.value?.id === id) {
      currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
    }
  } else ElMessage.error('签到失败')
}

function handleStart(id: string) {
  const r = scheduleStore.startSurgery(id)
  if (r) {
    ElMessage.success('手术已开始')
    if (currentSchedule.value?.id === id) {
      currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
    }
  } else ElMessage.error('操作失败')
}

function handleComplete(id: string) {
  const r = scheduleStore.completeSurgery(id)
  if (r) {
    ElMessage.success('手术已完成')
    if (currentSchedule.value?.id === id) {
      currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
    }
  } else ElMessage.error('操作失败')
}

async function handleCancel(s: SurgerySchedule) {
  try {
    const { value: reason } = await ElMessageBox.prompt(
      `确定取消排期 ${s.scheduleNo}？`,
      '取消排期',
      { confirmButtonText: '确认取消', cancelButtonText: '再想想', inputPlaceholder: '取消原因', type: 'warning' }
    )
    const r = scheduleStore.cancelSchedule(s.id, reason)
    if (r) ElMessage.success('已取消，候补队列将自动补位')
  } catch { /* cancelled */ }
}

async function handleCancelRow(s: SurgerySchedule) {
  await handleCancel(s)
  if (currentSchedule.value?.id === s.id) {
    currentSchedule.value = scheduleStore.schedules.find(x => x.id === s.id) || null
  }
}

function handleTimeout(id: string) {
  scheduleStore.timeoutRelease(id)
  ElMessage.success('已手动释放')
  if (currentSchedule.value?.id === id) {
    currentSchedule.value = scheduleStore.schedules.find(s => s.id === id) || null
  }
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
