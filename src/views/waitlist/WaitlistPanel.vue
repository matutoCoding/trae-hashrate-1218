<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><UserFilled /></el-icon>
          候补补位队列
        </h2>
        <p style="color: #909399; margin-top: 6px">
          管理候补登记、通知补位、自动补位。当前候排队列共
          <el-tag type="warning" effect="dark" size="small" style="margin: 0 4px">{{ waitingCount }}</el-tag>
          只等待补位
        </p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="showAddDialog()">
        新增候补
      </el-button>
    </div>

    <el-row :gutter="16" style="margin-bottom: 20px">
      <el-col :span="16">
        <div class="card-section" style="height: 100%">
          <div class="section-header">
            <h4 class="section-title" style="margin: 0">
              <el-icon><Tickets /></el-icon>
              候排队列
            </h4>
            <el-radio-group v-model="statusFilter" size="small">
              <el-radio-button value="waiting">排队中</el-radio-button>
              <el-radio-button value="notified">已通知</el-radio-button>
              <el-radio-button value="all">全部</el-radio-button>
            </el-radio-group>
          </div>

          <div v-if="displayItems.length === 0" style="padding: 60px 0">
            <el-empty description="暂无候补记录" />
          </div>

          <div v-else class="waitlist-queue">
            <div
              v-for="(item, idx) in displayItems"
              :key="item.id"
              class="waitlist-item"
              :class="{
                'waitlist-item-emergency': item.priority === 'emergency',
                'waitlist-item-urgent': item.priority === 'urgent',
                'waitlist-item-notified': item.status === 'notified'
              }"
            >
              <div class="waitlist-item-position">
                <div class="position-num">#{{ idx + 1 }}</div>
                <div v-if="item.priority === 'emergency'" class="priority-badge emergency">急诊</div>
                <div v-else-if="item.priority === 'urgent'" class="priority-badge urgent">加急</div>
              </div>
              <div class="waitlist-item-body">
                <div class="waitlist-item-header">
                  <span class="waitlist-no">{{ item.waitlistNo }}</span>
                  <el-tag :type="waitlistStatusType(item.status)" size="small" effect="light">
                    {{ waitlistStatusLabel(item.status) }}
                  </el-tag>
                  <span style="color: #909399; font-size: 12px; margin-left: auto">
                    {{ formatTime(item.createdAt) }}
                  </span>
                </div>
                <div class="waitlist-item-info">
                  <div class="pet-info-block">
                    <span class="pet-name">{{ item.petInfo.name }}</span>
                    <span class="pet-detail">
                      {{ petSpeciesLabel(item.petInfo.species) }} · {{ item.petInfo.breed }} ·
                      {{ item.petInfo.age }}{{ item.petInfo.ageUnit === 'year' ? '岁' : '月' }}
                    </span>
                  </div>
                  <div class="info-divider"></div>
                  <div>
                    <div class="info-label">手术类型</div>
                    <div class="info-value">{{ item.surgeryTypeName }}</div>
                  </div>
                  <div class="info-divider"></div>
                  <div>
                    <div class="info-label">主刀医生</div>
                    <div class="info-value">{{ item.surgeonName }}</div>
                  </div>
                  <div class="info-divider"></div>
                  <div>
                    <div class="info-label">主人/电话</div>
                    <div class="info-value">{{ item.petInfo.ownerName }} / {{ item.contactPhone }}</div>
                  </div>
                  <div v-if="item.preferredDate" class="info-divider"></div>
                  <div v-if="item.preferredDate">
                    <div class="info-label">期望日期</div>
                    <div class="info-value">{{ item.preferredDate }}</div>
                  </div>
                </div>
                <div v-if="item.reason" class="waitlist-item-reason">
                  <span class="reason-label">病情说明：</span>{{ item.reason }}
                </div>
                <div v-if="item.status === 'notified'" class="notification-info">
                  <el-icon style="color: #e6a23c"><Warning /></el-icon>
                  已通知补位，截止时间：
                  <strong>{{ formatTime(item.notificationDeadline) }}</strong>
                  <span v-if="isNotificationOverdue(item)" style="color: #f56c6c; margin-left: 8px">（已超时）</span>
                </div>
                <div v-if="item.status === 'scheduled'" class="notification-info" style="background: #f0f9eb; color: #67c23a">
                  <el-icon><CircleCheck /></el-icon>
                  已成功排期：排期编号 {{ item.scheduledScheduleId ? ('SS...' + item.scheduledScheduleId.slice(-4)) : '-' }}
                </div>
              </div>
              <div class="waitlist-item-actions">
                <template v-if="item.status === 'waiting'">
                  <el-button type="warning" size="small" :icon="Bell" @click="handleNotify(item)">
                    通知补位
                  </el-button>
                  <el-button type="primary" size="small" :icon="Check" @click="handleConfirm(item)">
                    直接排期
                  </el-button>
                </template>
                <template v-else-if="item.status === 'notified'">
                  <el-button type="success" size="small" :icon="Check" @click="handleConfirm(item)">
                    确认排期
                  </el-button>
                  <el-button size="small" @click="handleRequeue(item)">
                    重新排队
                  </el-button>
                </template>
                <el-button
                  type="danger"
                  size="small"
                  :icon="Delete"
                  link
                  @click="handleCancel(item)"
                >取消</el-button>
              </div>
            </div>
          </div>
        </div>
      </el-col>

      <el-col :span="8">
        <div class="card-section" style="margin-bottom: 16px">
          <h4 class="section-title" style="margin: 0 0 16px 0">补位统计</h4>
          <div style="display: flex; flex-direction: column; gap: 16px">
            <div class="mini-stat">
              <div class="mini-stat-label">排队中</div>
              <div class="mini-stat-value" style="color: #409eff">{{ stats.waiting }}</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-label">已通知待确认</div>
              <div class="mini-stat-value" style="color: #e6a23c">{{ stats.notified }}</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-label">已成功排期</div>
              <div class="mini-stat-value" style="color: #67c23a">{{ stats.scheduled }}</div>
            </div>
            <div class="mini-stat">
              <div class="mini-stat-label">已取消</div>
              <div class="mini-stat-value" style="color: #f56c6c">{{ stats.cancelled }}</div>
            </div>
          </div>
        </div>

        <div class="card-section">
          <h4 class="section-title" style="margin: 0 0 16px 0">可用时段查询</h4>
          <el-form label-width="80px" size="default">
            <el-form-item label="日期">
              <el-date-picker
                v-model="slotSearch.date"
                type="date"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
            <el-form-item label="手术台">
              <el-select
                v-model="slotSearch.tableId"
                placeholder="选择手术台"
                clearable
                style="width: 100%"
              >
                <el-option
                  v-for="t in tables"
                  :key="t.id"
                  :value="t.id"
                  :label="t.name"
                />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" style="width: 100%" @click="searchSlots">查询空闲时段</el-button>
            </el-form-item>
          </el-form>

          <div v-if="slotResult.length > 0" style="margin-top: 12px">
            <div style="font-size: 13px; color: #909399; margin-bottom: 8px">以下时段可安排候补补位：</div>
            <div
              v-for="slot in slotResult"
              :key="slot.tableId + slot.start"
              class="time-slot"
            >
              <div style="font-weight: 500">{{ slot.tableName }}</div>
              <div style="font-size: 13px; color: #67c23a">{{ slot.start }} - {{ slot.end }}</div>
            </div>
          </div>
          <el-empty v-else-if="slotSearched" description="该日无空闲时段" :image-size="60" />
        </div>
      </el-col>
    </el-row>

    <el-dialog
      v-model="addDialogVisible"
      title="新增候补登记"
      width="720px"
      :close-on-click-modal="false"
    >
      <el-form ref="addFormRef" :model="addForm" :rules="addFormRules" label-width="100px">
        <div class="card-section" style="padding: 16px; background: #fafafa">
          <h4 style="margin: 0 0 16px 0; font-size: 14px">🐾 宠物与主人信息</h4>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="选择宠物" prop="petId" required>
                <el-select
                  v-model="addForm.petId"
                  filterable
                  placeholder="搜索选择宠物"
                  @change="onPetChange"
                  style="width: 100%"
                >
                  <el-option
                    v-for="p in pets"
                    :key="p.id"
                    :value="p.id"
                    :label="`${p.name} (${p.ownerName} - ${p.ownerPhone})`"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="联系电话" prop="contactPhone" required>
                <el-input v-model="addForm.contactPhone" placeholder="紧急联系电话" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="手术类型" prop="surgeryTypeId" required>
                <el-select v-model="addForm.surgeryTypeId" filterable placeholder="选择手术类型" @change="onSurgeryTypeChange" style="width: 100%">
                  <el-option
                    v-for="st in surgeryTypes"
                    :key="st.id"
                    :value="st.id"
                    :label="st.name"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="主刀医生" prop="surgeonId" required>
                <el-select v-model="addForm.surgeonId" filterable placeholder="选择主刀医生" style="width: 100%">
                  <el-option v-for="u in surgeons" :key="u.id" :value="u.id" :label="u.name" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="优先级" prop="priority">
                <el-radio-group v-model="addForm.priority">
                  <el-radio-button value="normal">普通</el-radio-button>
                  <el-radio-button value="urgent">加急</el-radio-button>
                  <el-radio-button value="emergency">急诊</el-radio-button>
                </el-radio-group>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="期望日期">
                <el-date-picker
                  v-model="addForm.preferredDate"
                  type="date"
                  value-format="YYYY-MM-DD"
                  placeholder="可选"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="病情/原因" prop="reason" required>
                <el-input
                  v-model="addForm.reason"
                  type="textarea"
                  :rows="3"
                  placeholder="简述病情和候补原因"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addSaving" @click="submitAddForm">
          加入候补
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="confirmDialogVisible"
      title="确认排期补位"
      width="560px"
      :close-on-click-modal="false"
    >
      <div v-if="confirmingItem" style="padding: 10px 0">
        <el-alert
          type="success"
          :title="`候补 ${confirmingItem.waitlistNo} - ${confirmingItem.petInfo.name}`"
          show-icon
          :closable="false"
          style="margin-bottom: 16px"
        />
        <el-form :model="confirmForm" label-width="90px">
          <el-form-item label="手术台" required>
            <el-select v-model="confirmForm.tableId" placeholder="选择手术台" style="width: 100%">
              <el-option
                v-for="t in tables"
                :key="t.id"
                :value="t.id"
                :label="t.name"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="排期日期" required>
            <el-date-picker
              v-model="confirmForm.date"
              type="date"
              value-format="YYYY-MM-DD"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="开始时间" required>
            <el-time-picker
              v-model="confirmForm.startTime"
              format="HH:mm"
              value-format="HH:mm"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="结束时间" required>
            <el-time-picker
              v-model="confirmForm.endTime"
              format="HH:mm"
              value-format="HH:mm"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="confirmDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="confirmSaving" @click="doConfirm">
          确认排期
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useWaitlistStore } from '@/stores/waitlistStore'
import { useScheduleStore } from '@/stores/scheduleStore'
import { useAppStore } from '@/stores/appStore'
import type { WaitlistItem, Pet, SurgeryType } from '@/types'
import { WAITLIST_STATUS_LABELS, PET_SPECIES_LABELS } from '@/types'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus, UserFilled, Bell, Check, Delete, Warning, CircleCheck, Tickets
} from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const waitlistStore = useWaitlistStore()
const scheduleStore = useScheduleStore()
const appStore = useAppStore()

const statusFilter = ref('waiting')
const addDialogVisible = ref(false)
const addSaving = ref(false)
const addFormRef = ref()
const confirmDialogVisible = ref(false)
const confirmSaving = ref(false)
const confirmingItem = ref<WaitlistItem | null>(null)

const slotSearch = reactive({ date: dayjs().format('YYYY-MM-DD'), tableId: '' })
const slotSearched = ref(false)
const slotResult = ref<any[]>([])

const displayItems = computed(() => {
  const list = waitlistStore.waitingItems
  if (statusFilter.value === 'all') return waitlistStore.items
  if (statusFilter.value === 'waiting') return list.filter(i => i.status === 'waiting')
  if (statusFilter.value === 'notified') return list.filter(i => i.status === 'notified')
  return list
})

const waitingCount = computed(() => waitlistStore.waitingCount)
const tables = computed(() => scheduleStore.activeTables)
const pets = computed(() => appStore.pets)
const surgeryTypes = computed(() => appStore.surgeryTypes)
const surgeons = computed(() => appStore.surgeons)

const stats = computed(() => ({
  waiting: waitlistStore.items.filter(i => i.status === 'waiting').length,
  notified: waitlistStore.items.filter(i => i.status === 'notified').length,
  scheduled: waitlistStore.items.filter(i => i.status === 'scheduled').length,
  cancelled: waitlistStore.items.filter(i => i.status === 'cancelled').length
}))

const addForm = reactive({
  petId: '',
  petInfo: null as Pet | null,
  surgeryTypeId: '',
  surgeryTypeName: '',
  surgeonId: '',
  surgeonName: '',
  priority: 'normal' as WaitlistItem['priority'],
  preferredDate: '',
  reason: '',
  contactPhone: ''
})

const addFormRules = {
  petId: [{ required: true, message: '请选择宠物', trigger: 'change' }],
  surgeryTypeId: [{ required: true, message: '请选择手术类型', trigger: 'change' }],
  surgeonId: [{ required: true, message: '请选择主刀医生', trigger: 'change' }],
  reason: [{ required: true, message: '请填写病情原因', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请填写联系电话', trigger: 'blur' }]
}

const confirmForm = reactive({
  tableId: '',
  date: dayjs().format('YYYY-MM-DD'),
  startTime: '09:00',
  endTime: '10:00'
})

function waitlistStatusType(s: WaitlistItem['status']) {
  const map: Record<string, string> = {
    waiting: 'primary',
    notified: 'warning',
    confirmed: 'success',
    cancelled: 'danger',
    scheduled: 'success'
  }
  return map[s] as any
}
function waitlistStatusLabel(s: WaitlistItem['status']) { return WAITLIST_STATUS_LABELS[s] }
function petSpeciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }
function formatTime(iso?: string) { return iso ? dayjs(iso).format('YYYY-MM-DD HH:mm') : '-' }

function isNotificationOverdue(item: WaitlistItem) {
  if (!item.notificationDeadline) return false
  return dayjs().isAfter(dayjs(item.notificationDeadline))
}

function onPetChange(id: string) {
  const p = pets.value.find(x => x.id === id)
  addForm.petInfo = p || null
  if (p) addForm.contactPhone = p.ownerPhone
}

function onSurgeryTypeChange(id: string) {
  const st = surgeryTypes.value.find(x => x.id === id)
  addForm.surgeryTypeName = st?.name || ''
}

function showAddDialog() {
  Object.assign(addForm, {
    petId: '', petInfo: null, surgeryTypeId: '', surgeryTypeName: '',
    surgeonId: '', surgeonName: '', priority: 'normal', preferredDate: '',
    reason: '', contactPhone: ''
  })
  addDialogVisible.value = true
}

async function submitAddForm() {
  try {
    await addFormRef.value.validate()
  } catch { return }
  if (!addForm.petInfo) { ElMessage.error('请选择宠物'); return }
  const surgeon = surgeons.value.find(u => u.id === addForm.surgeonId)
  addSaving.value = true
  try {
    waitlistStore.add({
      petId: addForm.petInfo.id,
      petInfo: addForm.petInfo,
      surgeryTypeId: addForm.surgeryTypeId,
      surgeryTypeName: addForm.surgeryTypeName,
      surgeonId: addForm.surgeonId,
      surgeonName: surgeon?.name || '',
      preferredDate: addForm.preferredDate,
      reason: addForm.reason,
      priority: addForm.priority,
      contactPhone: addForm.contactPhone
    })
    ElMessage.success('已加入候排队列')
    addDialogVisible.value = false
  } finally {
    addSaving.value = false
  }
}

function handleNotify(item: WaitlistItem) {
  const r = waitlistStore.notify(item.id)
  if (r) ElMessage.success(`已通知补位，请在 ${waitlistStore.notificationTimeoutMinutes} 分钟内确认`)
}

async function handleRequeue(item: WaitlistItem) {
  try {
    await ElMessageBox.confirm(
      `将 ${item.waitlistNo} 重新放回队列末尾？`,
      '确认',
      { type: 'warning' }
    )
    item.status = 'waiting'
    item.notifiedAt = undefined
    item.notificationDeadline = undefined
    waitlistStore.update(item)
    waitlistStore['updatePositions']()
    ElMessage.success('已重新排队')
  } catch { /* cancelled */ }
}

function handleConfirm(item: WaitlistItem) {
  confirmingItem.value = item
  confirmForm.tableId = ''
  confirmForm.date = item.preferredDate || dayjs().format('YYYY-MM-DD')
  confirmForm.startTime = '09:00'
  confirmForm.endTime = '10:00'
  confirmDialogVisible.value = true
}

async function doConfirm() {
  if (!confirmingItem.value) return
  if (!confirmForm.tableId || !confirmForm.date || !confirmForm.startTime || !confirmForm.endTime) {
    ElMessage.warning('请完整填写排期信息')
    return
  }
  const conflict = scheduleStore.checkTimeConflict(
    confirmForm.tableId, confirmForm.date, confirmForm.startTime, confirmForm.endTime
  )
  if (conflict) {
    ElMessage.error(`时间冲突：与 ${conflict.scheduleNo} 重叠`)
    return
  }
  confirmSaving.value = true
  try {
    const { waitlist, schedule } = waitlistStore.confirm(
      confirmingItem.value.id,
      confirmForm.tableId,
      confirmForm.date,
      confirmForm.startTime,
      confirmForm.endTime
    )
    if (schedule) {
      ElMessage.success(`补位成功！排期编号 ${schedule.scheduleNo}`)
      confirmDialogVisible.value = false
    } else {
      ElMessage.error('排期失败，请检查时间冲突')
    }
  } finally {
    confirmSaving.value = false
  }
}

async function handleCancel(item: WaitlistItem) {
  try {
    const { value: reason } = await ElMessageBox.prompt(
      `取消候补 ${item.waitlistNo}？`,
      '取消候补',
      { confirmButtonText: '确认取消', cancelButtonText: '返回', inputPlaceholder: '取消原因（选填）', type: 'warning' }
    )
    waitlistStore.cancel(item.id, reason)
    ElMessage.success('已取消候补')
  } catch { /* cancelled */ }
}

function searchSlots() {
  if (!slotSearch.date) {
    ElMessage.warning('请选择日期')
    return
  }
  slotSearched.value = true
  slotResult.value = []
  const targetTables = slotSearch.tableId
    ? tables.value.filter(t => t.id === slotSearch.tableId)
    : tables.value
  for (const t of targetTables) {
    const scheduled = scheduleStore.getSchedulesByTableAndDate(t.id, slotSearch.date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
    let cursor = '08:00'
    const endOfDay = '20:00'
    for (const s of scheduled) {
      if (s.startTime > cursor) {
        slotResult.value.push({
          tableId: t.id, tableName: t.name, start: cursor, end: s.startTime
        })
      }
      if (s.endTime > cursor) cursor = s.endTime
    }
    if (cursor < endOfDay) {
      slotResult.value.push({
        tableId: t.id, tableName: t.name, start: cursor, end: endOfDay
      })
    }
  }
}

onMounted(() => {
  waitlistStore.load()
  scheduleStore.loadAll()
  appStore.loadAll()
})
</script>

<style scoped>
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.waitlist-queue {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.waitlist-item {
  display: flex;
  gap: 16px;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fff;
  transition: all 0.2s;
}

.waitlist-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.waitlist-item-emergency {
  border-left: 5px solid #f56c6c;
  background: linear-gradient(90deg, #fef0f0 0%, #fff 15%);
}

.waitlist-item-urgent {
  border-left: 5px solid #e6a23c;
  background: linear-gradient(90deg, #fdf6ec 0%, #fff 15%);
}

.waitlist-item-notified {
  background: linear-gradient(90deg, #fdf6ec 0%, #fff 15%);
}

.waitlist-item-position {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 60px;
}

.position-num {
  font-size: 24px;
  font-weight: 700;
  color: #409eff;
  line-height: 1.2;
}

.priority-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  color: #fff;
}

.priority-badge.emergency { background: #f56c6c; }
.priority-badge.urgent { background: #e6a23c; }

.waitlist-item-body {
  flex: 1;
  min-width: 0;
}

.waitlist-item-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.waitlist-no {
  font-family: 'Consolas', monospace;
  font-weight: 600;
  color: #303133;
}

.waitlist-item-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 12px;
  background: #fafafa;
  border-radius: 6px;
  margin-bottom: 8px;
}

.pet-info-block {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pet-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.pet-detail {
  font-size: 12px;
  color: #909399;
}

.info-divider {
  width: 1px;
  height: 28px;
  background: #e4e7ed;
}

.info-label {
  font-size: 11px;
  color: #909399;
  margin-bottom: 2px;
}

.info-value {
  font-size: 13px;
  color: #303133;
}

.waitlist-item-reason {
  font-size: 13px;
  color: #606266;
  padding: 6px 12px;
  background: #ecf5ff;
  border-radius: 4px;
  border-left: 2px solid #409eff;
  margin-top: 8px;
}

.reason-label {
  color: #409eff;
  font-weight: 500;
}

.notification-info {
  margin-top: 8px;
  padding: 8px 12px;
  background: #fdf6ec;
  color: #e6a23c;
  border-radius: 4px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.waitlist-item-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 110px;
  align-items: stretch;
}

.mini-stat {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 6px;
}

.mini-stat-label {
  font-size: 13px;
  color: #606266;
}

.mini-stat-value {
  font-size: 24px;
  font-weight: 700;
}

.time-slot {
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid #e1f3d8;
  background: #f0f9eb;
  border-radius: 6px;
  margin-bottom: 8px;
}
</style>
