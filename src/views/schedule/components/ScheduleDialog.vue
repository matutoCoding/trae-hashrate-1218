<template>
  <el-dialog
    :model-value="modelValue"
    @update:model-value="(v: boolean) => emit('update:modelValue', v)"
    :title="isEdit ? '编辑排期' : '新建手术排期'"
    width="900px"
    :close-on-click-modal="false"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      class="form-item-compact"
    >
      <div class="card-section" style="padding: 16px; background: #fafafa">
        <h4 class="section-title" style="margin: 0 0 16px 0; border: none; padding: 0; font-size: 14px">
          🐾 宠物信息
        </h4>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="选择宠物" prop="petId" required>
              <el-select
                v-model="formData.petId"
                filterable
                placeholder="搜索并选择宠物"
                @change="onPetChange"
                style="width: 100%"
              >
                <el-option
                  v-for="p in pets"
                  :key="p.id"
                  :value="p.id"
                  :label="`${p.name} (${p.ownerName} - ${p.ownerPhone})`"
                >
                  <div>
                    <strong>{{ p.name }}</strong>
                    <span style="margin-left: 8px; color: #909399; font-size: 12px">
                      {{ petSpeciesLabel(p.species) }} · {{ p.breed }} · {{ p.age }}{{ p.ageUnit === 'year' ? '岁' : '月' }}
                    </span>
                  </div>
                  <div style="font-size: 12px; color: #909399">
                    主人：{{ p.ownerName }} · {{ p.ownerPhone }}
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="手术类型" prop="surgeryTypeId" required>
              <el-select
                v-model="formData.surgeryTypeId"
                filterable
                placeholder="选择手术类型"
                @change="onSurgeryTypeChange"
                style="width: 100%"
              >
                <el-option-group
                  v-for="group in groupedSurgeryTypes"
                  :key="group.category"
                  :label="group.category"
                >
                  <el-option
                    v-for="st in group.items"
                    :key="st.id"
                    :value="st.id"
                    :label="st.name"
                  >
                    <span>{{ st.name }}</span>
                    <span style="float: right; color: #8492a6; font-size: 12px">
                      约{{ st.estimatedDuration }}分钟
                    </span>
                  </el-option>
                </el-option-group>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="优先级" prop="priority">
              <el-radio-group v-model="formData.priority">
                <el-radio-button value="normal">普通</el-radio-button>
                <el-radio-button value="urgent">加急</el-radio-button>
                <el-radio-button value="emergency">急诊</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="card-section" style="padding: 16px; background: #fafafa; margin-top: 12px">
        <h4 class="section-title" style="margin: 0 0 16px 0; border: none; padding: 0; font-size: 14px">
          📅 排期安排
        </h4>
        <el-row :gutter="16">
          <el-col :span="6">
            <el-form-item label="手术台" prop="operatingTableId" required>
              <el-select
                v-model="formData.operatingTableId"
                filterable
                placeholder="选择手术台"
                style="width: 100%"
              >
                <el-option
                  v-for="t in tables"
                  :key="t.id"
                  :value="t.id"
                  :label="`${t.name} (${t.code})`"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="手术日期" prop="scheduledDate" required>
              <el-date-picker
                v-model="formData.scheduledDate"
                type="date"
                format="YYYY-MM-DD"
                value-format="YYYY-MM-DD"
                placeholder="选择日期"
                :disabled-date="disablePastDates"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="开始时间" prop="startTime" required>
              <el-time-picker
                v-model="formData.startTime"
                format="HH:mm"
                value-format="HH:mm"
                placeholder="开始时间"
                @change="calculateEndTime"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="结束时间" prop="endTime" required>
              <el-time-picker
                v-model="formData.endTime"
                format="HH:mm"
                value-format="HH:mm"
                placeholder="结束时间"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="预计时长" prop="estimatedDuration">
              <el-input-number
                v-model="formData.estimatedDuration"
                :min="15"
                :step="15"
                step-strictly
                @change="calculateEndTime"
                style="width: 100%"
              />
              <span style="font-size: 12px; color: #909399">分钟</span>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="签到截止" prop="checkInDeadline">
              <el-time-picker
                v-model="checkInTime"
                format="HH:mm"
                value-format="HH:mm"
                placeholder="签到截止时间"
                style="width: 100%"
              />
              <span style="font-size: 12px; color: #909399">默认术前30分钟</span>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="主刀医生" prop="surgeonId" required>
              <el-select v-model="formData.surgeonId" filterable placeholder="选择主刀医生" style="width: 100%">
                <el-option v-for="u in surgeons" :key="u.id" :value="u.id" :label="u.name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="麻醉医师" prop="anesthesiologistId">
              <el-select v-model="formData.anesthesiologistId" filterable placeholder="选择麻醉医师" clearable style="width: 100%">
                <el-option v-for="u in anesthesiologists" :key="u.id" :value="u.id" :label="u.name" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-alert
          v-if="conflictSchedule"
          type="error"
          :title="`时间冲突：与排期 ${conflictSchedule.scheduleNo} (${conflictSchedule.startTime}-${conflictSchedule.endTime}) 重叠`"
          show-icon
          :closable="false"
          style="margin-bottom: 16px"
        />
      </div>

      <div class="card-section" style="padding: 16px; background: #fafafa; margin-top: 12px">
        <h4 class="section-title" style="margin: 0 0 16px 0; border: none; padding: 0; font-size: 14px">
          📋 手术详情
        </h4>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="主诉" prop="chiefComplaint" required>
              <el-input v-model="formData.chiefComplaint" type="textarea" :rows="2" placeholder="主要临床症状" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="初步诊断" prop="preliminaryDiagnosis" required>
              <el-input v-model="formData.preliminaryDiagnosis" type="textarea" :rows="2" placeholder="初步诊断结果" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="手术方案" prop="surgicalPlan">
              <el-input v-model="formData.surgicalPlan" type="textarea" :rows="3" placeholder="拟定的手术方案" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input v-model="formData.notes" type="textarea" :rows="2" placeholder="其他需要说明的事项" />
            </el-form-item>
          </el-col>
        </el-row>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="onCancel">取消</el-button>
      <el-button :loading="saving" type="primary" @click="onSubmit">
        {{ isEdit ? '保存修改' : '提交审批' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useAppStore } from '@/stores/appStore'
import { useScheduleStore } from '@/stores/scheduleStore'
import type { SurgerySchedule, Pet, SurgeryType, OperatingTable } from '@/types'
import { PET_SPECIES_LABELS } from '@/types'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'

const props = defineProps<{
  modelValue: boolean
  schedule: SurgerySchedule | null
  defaultDate?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'saved', schedule: SurgerySchedule): void
}>()

const appStore = useAppStore()
const scheduleStore = useScheduleStore()

const formRef = ref()
const saving = ref(false)
const checkInTime = ref('')
const conflictSchedule = ref<SurgerySchedule | null>(null)

const emptyForm = {
  petId: '',
  petInfo: null as Pet | null,
  surgeryTypeId: '',
  surgeryTypeName: '',
  operatingTableId: '',
  operatingTableName: '',
  surgeonId: '',
  surgeonName: '',
  anesthesiologistId: '',
  anesthesiologistName: '',
  scheduledDate: '',
  startTime: '',
  endTime: '',
  estimatedDuration: 60,
  checkInDeadline: '',
  status: 'pending_approval' as const,
  priority: 'normal',
  chiefComplaint: '',
  preliminaryDiagnosis: '',
  surgicalPlan: '',
  notes: '',
  currentApprovalNode: 'surgeon' as const
}

const formData = reactive({ ...emptyForm })

const isEdit = computed(() => !!props.schedule)

const pets = computed(() => appStore.pets)
const surgeryTypes = computed(() => appStore.surgeryTypes)
const tables = computed(() => scheduleStore.activeTables)
const surgeons = computed(() => appStore.surgeons)
const anesthesiologists = computed(() => appStore.anesthesiologists)

const groupedSurgeryTypes = computed(() => {
  const map = new Map<string, SurgeryType[]>()
  for (const st of surgeryTypes.value) {
    if (!map.has(st.category)) map.set(st.category, [])
    map.get(st.category)!.push(st)
  }
  return Array.from(map.entries()).map(([category, items]) => ({ category, items }))
})

const formRules = {
  petId: [{ required: true, message: '请选择宠物', trigger: 'change' }],
  surgeryTypeId: [{ required: true, message: '请选择手术类型', trigger: 'change' }],
  operatingTableId: [{ required: true, message: '请选择手术台', trigger: 'change' }],
  scheduledDate: [{ required: true, message: '请选择日期', trigger: 'change' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
  surgeonId: [{ required: true, message: '请选择主刀医生', trigger: 'change' }],
  chiefComplaint: [{ required: true, message: '请填写主诉', trigger: 'blur' }],
  preliminaryDiagnosis: [{ required: true, message: '请填写初步诊断', trigger: 'blur' }]
}

function petSpeciesLabel(species: Pet['species']) { return PET_SPECIES_LABELS[species] }

function disablePastDates(date: Date) {
  return date.getTime() < dayjs().startOf('day').valueOf()
}

function onPetChange(id: string) {
  const pet = pets.value.find(p => p.id === id)
  formData.petInfo = pet || null
}

function onSurgeryTypeChange(id: string) {
  const st = surgeryTypes.value.find(s => s.id === id)
  if (st) {
    formData.surgeryTypeName = st.name
    if (st.estimatedDuration) {
      formData.estimatedDuration = st.estimatedDuration
      calculateEndTime()
    }
  }
}

function calculateEndTime() {
  if (formData.startTime && formData.estimatedDuration) {
    const [h, m] = formData.startTime.split(':').map(Number)
    const start = dayjs().hour(h).minute(m)
    const end = start.add(formData.estimatedDuration, 'minute')
    formData.endTime = end.format('HH:mm')

    const deadline = start.subtract(30, 'minute')
    checkInTime.value = deadline.format('HH:mm')
  }
  checkConflict()
}

function checkConflict() {
  if (!formData.operatingTableId || !formData.scheduledDate || !formData.startTime || !formData.endTime) {
    conflictSchedule.value = null
    return
  }
  conflictSchedule.value = scheduleStore.checkTimeConflict(
    formData.operatingTableId,
    formData.scheduledDate,
    formData.startTime,
    formData.endTime,
    props.schedule?.id
  )
}

watch(
  () => [formData.operatingTableId, formData.scheduledDate, formData.startTime, formData.endTime],
  checkConflict
)

function resetForm() {
  Object.assign(formData, emptyForm)
  formData.scheduledDate = props.defaultDate || dayjs().format('YYYY-MM-DD')
  conflictSchedule.value = null
  checkInTime.value = ''
}

function fillForm(s: SurgerySchedule) {
  formData.petId = s.petId
  formData.petInfo = s.petInfo
  formData.surgeryTypeId = s.surgeryTypeId
  formData.surgeryTypeName = s.surgeryTypeName
  formData.operatingTableId = s.operatingTableId
  formData.operatingTableName = s.operatingTableName
  formData.surgeonId = s.surgeonId
  formData.surgeonName = s.surgeonName
  formData.anesthesiologistId = s.anesthesiologistId || ''
  formData.anesthesiologistName = s.anesthesiologistName || ''
  formData.scheduledDate = s.scheduledDate
  formData.startTime = s.startTime
  formData.endTime = s.endTime
  formData.estimatedDuration = s.estimatedDuration
  formData.priority = s.priority
  formData.chiefComplaint = s.chiefComplaint
  formData.preliminaryDiagnosis = s.preliminaryDiagnosis
  formData.surgicalPlan = s.surgicalPlan
  formData.notes = s.notes || ''
  if (s.checkInDeadline) {
    checkInTime.value = dayjs(s.checkInDeadline).format('HH:mm')
  }
}

onMounted(() => {
  appStore.loadPets()
  appStore.loadSurgeryTypes()
  scheduleStore.loadTables()
  appStore.loadUsers()
  resetForm()
})

watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      if (props.schedule) {
        fillForm(props.schedule)
      } else {
        resetForm()
      }
    } else {
      formRef.value?.clearValidate()
    }
  }
)

function onCancel() {
  emit('update:modelValue', false)
}

async function onSubmit() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  if (conflictSchedule.value) {
    ElMessage.error('存在时间冲突，请先调整时间或手术台')
    return
  }
  if (!formData.petInfo) {
    ElMessage.error('请选择宠物')
    return
  }

  saving.value = true
  try {
    const table = tables.value.find(t => t.id === formData.operatingTableId)
    const surgeon = surgeons.value.find(u => u.id === formData.surgeonId)
    const anes = formData.anesthesiologistId
      ? anesthesiologists.value.find(u => u.id === formData.anesthesiologistId)
      : null

    let checkInDeadline = ''
    if (formData.scheduledDate && (checkInTime.value || formData.startTime)) {
      const t = checkInTime.value
        ? checkInTime.value
        : dayjs(formData.startTime, 'HH:mm').subtract(30, 'minute').format('HH:mm')
      checkInDeadline = dayjs(`${formData.scheduledDate} ${t}`).toISOString()
    }

    if (isEdit.value && props.schedule) {
      const updated: SurgerySchedule = {
        ...props.schedule,
        ...formData,
        operatingTableName: table?.name || formData.operatingTableName,
        surgeonName: surgeon?.name || formData.surgeonName,
        anesthesiologistName: anes?.name || '',
        checkInDeadline,
        status: props.schedule.status.startsWith('rejected')
          ? 'pending_approval'
          : props.schedule.status === 'pending_approval'
          ? 'pending_approval'
          : props.schedule.status,
        currentApprovalNode: props.schedule.status.startsWith('rejected') || props.schedule.status === 'pending_approval'
          ? 'surgeon'
          : props.schedule.currentApprovalNode
      }
      const saved = scheduleStore.updateSchedule(updated)
      emit('saved', saved)
    } else {
      const scheduleData = {
        ...formData,
        operatingTableName: table?.name || '',
        surgeonName: surgeon?.name || '',
        anesthesiologistName: anes?.name || '',
        checkInDeadline
      }
      const saved = scheduleStore.addSchedule(scheduleData as any)
      emit('saved', saved)
    }
  } finally {
    saving.value = false
  }
}
</script>
