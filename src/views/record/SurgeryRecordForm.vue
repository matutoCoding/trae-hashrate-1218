<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><DocumentAdd /></el-icon>
          手术档案登记
        </h2>
        <p style="color: #909399; margin-top: 6px">登记手术详情、麻醉记录、术后医嘱等信息</p>
      </div>
      <div style="display: flex; gap: 12px">
        <el-select
          v-model="scheduleFilter"
          filterable
          placeholder="选择关联排期（可选）"
          style="width: 300px"
          size="large"
          clearable
          @change="onScheduleSelect"
        >
          <el-option
            v-for="s in completedSchedules"
            :key="s.id"
            :value="s.id"
            :label="`${s.scheduleNo} - ${s.petInfo.name} - ${s.surgeryTypeName}`"
          />
        </el-select>
      </div>
    </div>

    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      class="form-item-compact"
    >
      <div class="card-section">
        <h4 class="section-title">基础信息</h4>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="宠物" prop="petId">
              <el-select
                v-model="formData.petId"
                filterable
                placeholder="选择宠物"
                @change="onPetChange"
                style="width: 100%"
              >
                <el-option
                  v-for="p in pets"
                  :key="p.id"
                  :value="p.id"
                  :label="`${p.name} (${p.ownerName})`"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="手术台" prop="operatingTableId">
              <el-select v-model="formData.operatingTableId" placeholder="选择手术台" style="width: 100%">
                <el-option
                  v-for="t in tables"
                  :key="t.id"
                  :value="t.id"
                  :label="t.name"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="主刀医生" prop="surgeonId">
              <el-select v-model="formData.surgeonId" filterable placeholder="选择主刀医生" style="width: 100%">
                <el-option v-for="u in surgeons" :key="u.id" :value="u.id" :label="u.name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="麻醉医师" prop="anesthesiologistId">
              <el-select v-model="formData.anesthesiologistId" filterable placeholder="选择麻醉医师" clearable style="width: 100%">
                <el-option v-for="u in anesthesiologists" :key="u.id" :value="u.id" :label="u.name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="手术日期" prop="surgeryDate">
              <el-date-picker
                v-model="formData.surgeryDate"
                type="date"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label="开始时间" prop="startTime">
              <el-time-picker
                v-model="formData.startTime"
                format="HH:mm"
                value-format="HH:mm"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label="结束时间" prop="endTime">
              <el-time-picker
                v-model="formData.endTime"
                format="HH:mm"
                value-format="HH:mm"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="助手">
              <el-select
                v-model="formData.assistants"
                multiple
                filterable
                placeholder="选择参与的助手（可多选）"
                style="width: 100%"
              >
                <el-option
                  v-for="u in allUsers"
                  :key="u.id"
                  :value="u.name"
                  :label="`${u.name} (${roleLabel(u.role)})`"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="card-section">
        <h4 class="section-title">麻醉信息</h4>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="麻醉方式" prop="anesthesiaType">
              <el-select v-model="formData.anesthesiaType" placeholder="选择麻醉方式" style="width: 100%">
                <el-option label="吸入麻醉" value="吸入麻醉" />
                <el-option label="静脉麻醉" value="静脉麻醉" />
                <el-option label="静吸复合麻醉" value="静吸复合麻醉" />
                <el-option label="局部麻醉" value="局部麻醉" />
                <el-option label="硬膜外麻醉" value="硬膜外麻醉" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="麻醉药物">
              <el-select
                v-model="formData.anesthesiaAgents"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入药物名称，回车添加"
                style="width: 100%"
              >
                <el-option v-for="a in commonAnesthetics" :key="a" :value="a" :label="a" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="card-section">
        <h4 class="section-title">手术过程</h4>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="手术过程" prop="surgicalProcedure">
              <el-input
                v-model="formData.surgicalProcedure"
                type="textarea"
                :rows="6"
                placeholder="详细描述手术过程，包括术式、操作步骤等"
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="术中发现">
              <el-input
                v-model="formData.findings"
                type="textarea"
                :rows="3"
                placeholder="术中发现的异常情况"
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="并发症">
              <el-input
                v-model="formData.complications"
                type="textarea"
                :rows="3"
                placeholder="术中、术后出现的并发症"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div class="card-section">
        <h4 class="section-title">术后处理</h4>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="术后医嘱" prop="postOpInstructions">
              <el-input
                v-model="formData.postOpInstructions"
                type="textarea"
                :rows="4"
                placeholder="详细的术后注意事项"
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="用药方案">
              <el-select
                v-model="formData.medications"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入药物名称及用法，回车添加"
                style="width: 100%"
              >
                <el-option v-for="m in commonMedications" :key="m" :value="m" :label="m" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="出院医嘱">
              <el-input
                v-model="formData.dischargeInstructions"
                type="textarea"
                :rows="3"
                placeholder="出院后的护理注意事项、复诊要求等"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="复诊日期">
              <el-date-picker
                v-model="formData.followUpDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="建议复诊时间"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </div>

      <div style="display: flex; justify-content: center; gap: 16px; padding: 20px 0">
        <el-button size="large" @click="onCancel">取消</el-button>
        <el-button size="large" @click="onSaveDraft">保存草稿</el-button>
        <el-button size="large" type="primary" :loading="saving" @click="onSubmit">
          提交保存
        </el-button>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/appStore'
import { useScheduleStore } from '@/stores/scheduleStore'
import type { SurgeryRecord, SurgerySchedule, Pet, User } from '@/types'
import { surgeryRecordRepository } from '@/utils/storage'
import { generateId } from '@/utils/storage'
import { ElMessage } from 'element-plus'
import { DocumentAdd } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const scheduleStore = useScheduleStore()

const formRef = ref()
const saving = ref(false)
const scheduleFilter = ref('')

const commonAnesthetics = [
  '异氟烷', '七氟烷', '地氟烷', '丙泊酚', '依托咪酯',
  '右美托咪定', '美托咪定', '阿托品', '布托啡诺', '吗啡',
  '利多卡因', '罗哌卡因', '布比卡因', '氯胺酮', '赛拉嗪'
]

const commonMedications = [
  '头孢氨苄 250mg BID', '阿莫西林克拉维酸 62.5mg BID',
  '美洛昔康 0.1mg/kg SID', '卡洛芬 4.4mg/kg SID',
  '加巴喷丁 10mg/kg TID', '曲马多 4mg/kg TID',
  '奥美拉唑 0.5mg/kg SID', '马罗匹坦 1mg/kg SID',
  '甲硝唑 15mg/kg BID', '恩诺沙星 5mg/kg SID'
]

const pets = computed(() => appStore.pets)
const tables = computed(() => scheduleStore.activeTables)
const surgeons = computed(() => appStore.surgeons)
const anesthesiologists = computed(() => appStore.anesthesiologists)
const allUsers = computed(() => appStore.users.filter(u => u.active))

const completedSchedules = computed(() =>
  scheduleStore.schedules.filter(s => s.status === 'completed' || s.status === 'in_progress')
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate))
)

const emptyForm = () => ({
  scheduleId: '',
  petId: '',
  petInfo: null as Pet | null,
  operatingTableId: '',
  operatingTableName: '',
  surgeonId: '',
  surgeonName: '',
  anesthesiologistId: '',
  anesthesiologistName: '',
  assistants: [] as string[],
  surgeryDate: dayjs().format('YYYY-MM-DD'),
  startTime: '09:00',
  endTime: '10:00',
  actualDuration: 0,
  anesthesiaType: '',
  anesthesiaAgents: [] as string[],
  surgicalProcedure: '',
  findings: '',
  complications: '',
  postOpInstructions: '',
  medications: [] as string[],
  dischargeInstructions: '',
  recordedBy: appStore.currentUser?.name || '',
  recordedAt: new Date().toISOString(),
  followUpDate: ''
})

const formData = reactive<any>(emptyForm())

const formRules = {
  petId: [{ required: true, message: '请选择宠物', trigger: 'change' }],
  operatingTableId: [{ required: true, message: '请选择手术台', trigger: 'change' }],
  surgeonId: [{ required: true, message: '请选择主刀医生', trigger: 'change' }],
  surgeryDate: [{ required: true, message: '请选择手术日期', trigger: 'change' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
  anesthesiaType: [{ required: true, message: '请选择麻醉方式', trigger: 'change' }],
  surgicalProcedure: [{ required: true, message: '请填写手术过程', trigger: 'blur' }],
  postOpInstructions: [{ required: true, message: '请填写术后医嘱', trigger: 'blur' }]
}

function roleLabel(role: User['role']) {
  const map: Record<string, string> = {
    surgeon: '主刀', anesthesiologist: '麻醉',
    director: '主任', receptionist: '前台', admin: '管理'
  }
  return map[role] || role
}

function onPetChange(id: string) {
  const p = pets.value.find(x => x.id === id)
  formData.petInfo = p || null
}

function onScheduleSelect(id: string) {
  const s = completedSchedules.value.find(x => x.id === id)
  if (s) fillFromSchedule(s)
}

function fillFromSchedule(s: SurgerySchedule) {
  formData.scheduleId = s.id
  formData.petId = s.petId
  formData.petInfo = s.petInfo
  formData.operatingTableId = s.operatingTableId
  formData.operatingTableName = s.operatingTableName
  formData.surgeonId = s.surgeonId
  formData.surgeonName = s.surgeonName
  if (s.anesthesiologistId) {
    formData.anesthesiologistId = s.anesthesiologistId
    formData.anesthesiologistName = s.anesthesiologistName
  }
  formData.surgeryDate = s.scheduledDate
  formData.startTime = s.actualStartTime ? dayjs(s.actualStartTime).format('HH:mm') : s.startTime
  formData.endTime = s.actualEndTime ? dayjs(s.actualEndTime).format('HH:mm') : s.endTime
  formData.surgicalProcedure = s.surgicalPlan
    ? `术前计划：${s.surgicalPlan}\n\n实际手术过程：`
    : ''
}

function calculateDuration() {
  try {
    const [sh, sm] = formData.startTime.split(':').map(Number)
    const [eh, em] = formData.endTime.split(':').map(Number)
    return (eh * 60 + em) - (sh * 60 + sm)
  } catch {
    return 0
  }
}

function buildRecordData(): SurgeryRecord {
  const table = tables.value.find(t => t.id === formData.operatingTableId)
  const surgeon = surgeons.value.find(u => u.id === formData.surgeonId)
  const anes = formData.anesthesiologistId
    ? anesthesiologists.value.find(u => u.id === formData.anesthesiologistId)
    : null

  return {
    id: generateId(),
    scheduleId: formData.scheduleId,
    petId: formData.petId,
    petInfo: formData.petInfo,
    operatingTableId: formData.operatingTableId,
    operatingTableName: table?.name || formData.operatingTableName,
    surgeonId: formData.surgeonId,
    surgeonName: surgeon?.name || formData.surgeonName,
    anesthesiologistId: formData.anesthesiologistId,
    anesthesiologistName: anes?.name || formData.anesthesiologistName,
    assistants: formData.assistants,
    surgeryDate: formData.surgeryDate,
    startTime: formData.startTime,
    endTime: formData.endTime,
    actualDuration: calculateDuration(),
    anesthesiaType: formData.anesthesiaType,
    anesthesiaAgents: formData.anesthesiaAgents,
    surgicalProcedure: formData.surgicalProcedure,
    findings: formData.findings,
    complications: formData.complications,
    postOpInstructions: formData.postOpInstructions,
    medications: formData.medications,
    dischargeInstructions: formData.dischargeInstructions,
    recordedBy: appStore.currentUser?.name || '系统',
    recordedAt: new Date().toISOString(),
    followUpDate: formData.followUpDate
  }
}

function onCancel() {
  router.push('/record/list')
}

function onSaveDraft() {
  if (!formData.petId) {
    ElMessage.warning('请选择宠物')
    return
  }
  if (!formData.operatingTableId) {
    ElMessage.warning('请选择手术台')
    return
  }
  if (!formData.surgeonId) {
    ElMessage.warning('请选择主刀医生')
    return
  }
  if (!formData.surgeryDate || !formData.startTime || !formData.endTime) {
    ElMessage.warning('请填写手术日期和开始/结束时间')
    return
  }
  try {
    const data = buildRecordData()
    surgeryRecordRepository.save(data)
    appStore.loadRecords()
    ElMessage.success('草稿已保存')
    router.push('/record/list')
  } catch (e) {
    ElMessage.error('保存失败')
  }
}

async function onSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    ElMessage.warning('请填写必填项')
    return
  }

  saving.value = true
  try {
    const data = buildRecordData()
    surgeryRecordRepository.save(data)
    appStore.loadRecords()
    ElMessage.success('手术档案已提交保存')
    router.push('/record/list')
  } catch (e) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  appStore.loadAll()
  scheduleStore.loadAll()
  if (route.query.scheduleId) {
    const sid = route.query.scheduleId as string
    scheduleFilter.value = sid
    const s = scheduleStore.schedules.find(x => x.id === sid)
    if (s) fillFromSchedule(s)
  }
  if (appStore.currentUser) {
    formData.recordedBy = appStore.currentUser.name
  }
})
</script>
