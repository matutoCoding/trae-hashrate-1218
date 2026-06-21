<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><Document /></el-icon>
          手术档案
        </h2>
        <p style="color: #909399; margin-top: 6px">查看、搜索和管理历史手术档案</p>
      </div>
      <el-button type="primary" size="large" :icon="DocumentAdd" @click="$router.push('/record/new')">
        新建档案
      </el-button>
    </div>

    <div class="card-section">
      <el-form :inline="true" :model="filters" label-width="80px">
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="filters.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始"
            end-placeholder="结束"
            style="width: 260px"
          />
        </el-form-item>
        <el-form-item label="手术台">
          <el-select v-model="filters.tableId" placeholder="全部" clearable style="width: 160px">
            <el-option v-for="t in tables" :key="t.id" :value="t.id" :label="t.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="主刀医生">
          <el-select v-model="filters.surgeonId" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="u in surgeons" :key="u.id" :value="u.id" :label="u.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input
            v-model="filters.keyword"
            placeholder="宠物名/主人/排期号"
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
        empty-text="暂无手术档案"
      >
        <el-table-column label="档案编号" width="200" fixed>
          <template #default="{ row }">{{ `SR-${row.id.slice(-8).toUpperCase()}` }}</template>
        </el-table-column>
        <el-table-column label="宠物信息" width="180">
          <template #default="{ row }">
            <div style="font-weight: 500">{{ row.petInfo.name }}</div>
            <div style="font-size: 12px; color: #909399">
              {{ petSpeciesLabel(row.petInfo.species) }} · {{ row.petInfo.breed }} ·
              {{ row.petInfo.weight }}kg
            </div>
          </template>
        </el-table-column>
        <el-table-column label="主人信息" width="150">
          <template #default="{ row }">
            <div>{{ row.petInfo.ownerName }}</div>
            <div style="font-size: 12px; color: #909399">{{ row.petInfo.ownerPhone }}</div>
          </template>
        </el-table-column>
        <el-table-column label="手术信息" width="220">
          <template #default="{ row }">
            <div style="font-weight: 500">{{ row.anesthesiaType }} | {{ row.surgeryDate }}</div>
            <div style="font-size: 12px; color: #909399">
              {{ row.startTime }}-{{ row.endTime }} · {{ row.actualDuration }}分钟
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="operatingTableName" label="手术台" width="110" />
        <el-table-column prop="surgeonName" label="主刀" width="90" />
        <el-table-column label="麻醉医师" width="100">
          <template #default="{ row }">
            {{ row.anesthesiologistName || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="麻醉药物" width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <el-tag
              v-for="a in row.anesthesiaAgents.slice(0, 2)"
              :key="a"
              size="small"
              effect="plain"
              style="margin: 2px"
            >{{ a }}</el-tag>
            <span v-if="row.anesthesiaAgents.length > 2" style="font-size: 12px; color: #909399">
              +{{ row.anesthesiaAgents.length - 2 }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="有无并发症" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.complications" type="danger" size="small">有</el-tag>
            <el-tag v-else type="success" size="small" effect="plain">无</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="登记时间" width="160">
          <template #default="{ row }">{{ formatTime(row.recordedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDetail(row)">查看</el-button>
            <el-button size="small" link type="primary" @click="printRecord(row)">打印</el-button>
            <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="filteredData.length"
        layout="total, sizes, prev, pager, next, jumper"
        background
        style="margin-top: 20px; justify-content: flex-end"
      />
    </div>

    <el-dialog
      v-model="detailVisible"
      title="手术档案详情"
      width="800px"
    >
      <div v-if="currentRecord" class="record-detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="档案编号" :span="1">
            SR-{{ currentRecord.id.slice(-8).toUpperCase() }}
          </el-descriptions-item>
          <el-descriptions-item label="关联排期" :span="1">
            {{ currentRecord.scheduleId ? `SS-...${currentRecord.scheduleId.slice(-4)}` : '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="宠物">
            {{ currentRecord.petInfo.name }}（{{ petSpeciesLabel(currentRecord.petInfo.species) }}，{{ currentRecord.petInfo.breed }}）
          </el-descriptions-item>
          <el-descriptions-item label="主人">
            {{ currentRecord.petInfo.ownerName }} · {{ currentRecord.petInfo.ownerPhone }}
          </el-descriptions-item>
          <el-descriptions-item label="手术日期">
            {{ currentRecord.surgeryDate }}
          </el-descriptions-item>
          <el-descriptions-item label="手术时段">
            {{ currentRecord.startTime }} - {{ currentRecord.endTime }}（{{ currentRecord.actualDuration }}分钟）
          </el-descriptions-item>
          <el-descriptions-item label="手术台">
            {{ currentRecord.operatingTableName }}
          </el-descriptions-item>
          <el-descriptions-item label="主刀医生">
            {{ currentRecord.surgeonName }}
          </el-descriptions-item>
          <el-descriptions-item label="麻醉医师" :span="1">
            {{ currentRecord.anesthesiologistName || '未指派' }}
          </el-descriptions-item>
          <el-descriptions-item label="助手" :span="1">
            {{ currentRecord.assistants.length ? currentRecord.assistants.join('、') : '无' }}
          </el-descriptions-item>
          <el-descriptions-item label="麻醉方式" :span="1">
            {{ currentRecord.anesthesiaType }}
          </el-descriptions-item>
          <el-descriptions-item label="麻醉药物" :span="1">
            {{ currentRecord.anesthesiaAgents.length ? currentRecord.anesthesiaAgents.join('、') : '无' }}
          </el-descriptions-item>
        </el-descriptions>

        <div style="margin-top: 20px">
          <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #409eff">手术过程</h4>
          <div style="white-space: pre-wrap; background: #fafafa; padding: 12px; border-radius: 6px; line-height: 1.7">
            {{ currentRecord.surgicalProcedure || '无' }}
          </div>
        </div>

        <el-row :gutter="16" style="margin-top: 16px">
          <el-col :span="12">
            <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #e6a23c">术中发现</h4>
            <div style="white-space: pre-wrap; background: #fafafa; padding: 12px; border-radius: 6px; min-height: 80px">
              {{ currentRecord.findings || '无特殊发现' }}
            </div>
          </el-col>
          <el-col :span="12">
            <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #f56c6c">并发症</h4>
            <div style="white-space: pre-wrap; background: #fafafa; padding: 12px; border-radius: 6px; min-height: 80px">
              {{ currentRecord.complications || '无并发症' }}
            </div>
          </el-col>
        </el-row>

        <div style="margin-top: 16px">
          <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #67c23a">术后医嘱</h4>
          <div style="white-space: pre-wrap; background: #f0f9eb; padding: 12px; border-radius: 6px; line-height: 1.7">
            {{ currentRecord.postOpInstructions || '-' }}
          </div>
        </div>

        <div style="margin-top: 16px">
          <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #909399">用药方案</h4>
          <div v-if="currentRecord.medications.length">
            <el-tag
              v-for="m in currentRecord.medications"
              :key="m"
              style="margin: 4px 4px 4px 0"
            >{{ m }}</el-tag>
          </div>
          <div v-else style="color: #909399">无</div>
        </div>

        <el-row :gutter="16" style="margin-top: 16px">
          <el-col :span="12">
            <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #909399">出院医嘱</h4>
            <div style="white-space: pre-wrap; background: #fafafa; padding: 12px; border-radius: 6px; min-height: 60px">
              {{ currentRecord.dischargeInstructions || '-' }}
            </div>
          </el-col>
          <el-col :span="12">
            <h4 style="margin: 0 0 8px 0; padding-left: 8px; border-left: 3px solid #909399">复诊/登记信息</h4>
            <div style="background: #fafafa; padding: 12px; border-radius: 6px">
              <div>建议复诊日期：<strong>{{ currentRecord.followUpDate || '无' }}</strong></div>
              <div style="margin-top: 8px; color: #909399; font-size: 13px">
                登记人：{{ currentRecord.recordedBy }} · {{ formatTime(currentRecord.recordedAt) }}
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="printRecord(currentRecord!)">
          <el-icon><Printer /></el-icon>打印档案
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useAppStore } from '@/stores/appStore'
import { useScheduleStore } from '@/stores/scheduleStore'
import type { SurgeryRecord, Pet } from '@/types'
import { PET_SPECIES_LABELS } from '@/types'
import { surgeryRecordRepository } from '@/utils/storage'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Document, DocumentAdd, Printer } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const appStore = useAppStore()
const scheduleStore = useScheduleStore()

const filters = reactive({
  dateRange: [] as string[],
  tableId: '',
  surgeonId: '',
  keyword: ''
})

const currentPage = ref(1)
const pageSize = ref(20)
const detailVisible = ref(false)
const currentRecord = ref<SurgeryRecord | null>(null)

const tables = computed(() => scheduleStore.tables)
const surgeons = computed(() => appStore.surgeons)

const records = computed(() => appStore.records)

const filteredData = computed(() => {
  const list = records.value
    .filter(r => r && r.petInfo)
    .map(r => ({
      ...r,
      petInfo: r.petInfo || { name: '未知', species: 'dog' as const, breed: '', weight: 0, ownerName: '', ownerPhone: '' },
      anesthesiaAgents: Array.isArray(r.anesthesiaAgents) ? r.anesthesiaAgents : [],
      medications: Array.isArray(r.medications) ? r.medications : [],
      assistants: Array.isArray(r.assistants) ? r.assistants : []
    }))
  let result = [...list]
  if (filters.dateRange && filters.dateRange.length === 2) {
    result = result.filter(r => r.surgeryDate >= filters.dateRange![0] && r.surgeryDate <= filters.dateRange![1])
  }
  if (filters.tableId) {
    result = result.filter(r => r.operatingTableId === filters.tableId)
  }
  if (filters.surgeonId) {
    result = result.filter(r => r.surgeonId === filters.surgeonId)
  }
  if (filters.keyword) {
    const kw = filters.keyword.toLowerCase()
    result = result.filter(r =>
      (r.petInfo.name || '').toLowerCase().includes(kw) ||
      (r.petInfo.ownerName || '').toLowerCase().includes(kw) ||
      (r.petInfo.ownerPhone || '').includes(kw) ||
      (r.scheduleId || '').toLowerCase().includes(kw) ||
      (r.id || '').toLowerCase().includes(kw)
    )
  }
  return result.sort((a, b) => (b.recordedAt || '').localeCompare(a.recordedAt || ''))
})

const pagedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

function resetFilters() {
  filters.dateRange = []
  filters.tableId = ''
  filters.surgeonId = ''
  filters.keyword = ''
  currentPage.value = 1
}

function petSpeciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }
function formatTime(iso: string) { return dayjs(iso).format('YYYY-MM-DD HH:mm') }

function showDetail(r: SurgeryRecord) {
  currentRecord.value = r
  detailVisible.value = true
}

function printRecord(r: SurgeryRecord) {
  ElMessage.info('打印功能：可调用系统打印对话框输出档案')
  console.log('Print record:', r)
}

async function handleDelete(r: SurgeryRecord) {
  try {
    await ElMessageBox.confirm(
      `确定删除档案 SR-${r.id.slice(-8).toUpperCase()}？删除后无法恢复。`,
      '删除确认',
      { type: 'warning', confirmButtonText: '确定删除' }
    )
    surgeryRecordRepository.delete(r.id)
    appStore.loadRecords()
    ElMessage.success('已删除')
  } catch { /* cancelled */ }
}

onMounted(() => {
  appStore.loadAll()
  scheduleStore.loadTables()
})
</script>

<style scoped>
.record-detail :deep(.el-descriptions__label) {
  width: 100px;
}
</style>
