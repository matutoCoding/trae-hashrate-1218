<template>
  <div class="page-container">
    <div v-if="schedule" class="assess-container">
      <div class="page-header" style="padding: 0">
        <div>
          <h2 class="page-title">
            <el-icon style="vertical-align: middle; margin-right: 8px"><Monitor /></el-icon>
            术前麻醉评估
          </h2>
          <p style="color: #909399; margin-top: 6px">
            为宠物进行麻醉前身体状况评估，制定麻醉方案
          </p>
        </div>
        <div>
          <el-button @click="$router.back()">
            <el-icon><ArrowLeft /></el-icon>返回
          </el-button>
        </div>
      </div>

      <el-card class="info-card">
        <template #header>
          <div class="card-header">
            <el-tag type="primary" size="large" effect="dark">{{ schedule.scheduleNo }}</el-tag>
            <el-tag :type="scheduleStatusType" style="margin-left: 8px">
              {{ scheduleStatusLabel }}
            </el-tag>
            <el-tag
              v-if="schedule.priority === 'emergency'"
              type="danger"
              effect="dark"
              style="margin-left: 8px"
            >急诊</el-tag>
            <el-tag
              v-else-if="schedule.priority === 'urgent'"
              type="warning"
              style="margin-left: 8px"
            >加急</el-tag>
            <span style="margin-left: auto; color: #909399; font-size: 13px">
              {{ schedule.scheduledDate }} · {{ schedule.startTime }}-{{ schedule.endTime }}
              · {{ schedule.operatingTableName }}
            </span>
          </div>
        </template>

        <el-descriptions :column="4" size="small" border>
          <el-descriptions-item label="宠物">
            <strong>{{ schedule.petInfo.name }}</strong>
          </el-descriptions-item>
          <el-descriptions-item label="品种">
            {{ petSpeciesLabel(schedule.petInfo.species) }} · {{ schedule.petInfo.breed }}
          </el-descriptions-item>
          <el-descriptions-item label="年龄/性别">
            {{ schedule.petInfo.age }}{{ schedule.petInfo.ageUnit === 'year' ? '岁' : '月' }}
            · {{ petGenderLabel(schedule.petInfo.gender) }}
          </el-descriptions-item>
          <el-descriptions-item label="体重">
            {{ schedule.petInfo.weight }} kg
          </el-descriptions-item>
          <el-descriptions-item label="手术类型">
            {{ schedule.surgeryTypeName }}
          </el-descriptions-item>
          <el-descriptions-item label="预计时长">
            {{ schedule.estimatedDuration }} 分钟
          </el-descriptions-item>
          <el-descriptions-item label="主刀医生">
            {{ schedule.surgeonName }}
          </el-descriptions-item>
          <el-descriptions-item label="主人/电话">
            {{ schedule.petInfo.ownerName }} · {{ schedule.petInfo.ownerPhone }}
          </el-descriptions-item>
          <el-descriptions-item label="主诉" :span="2">
            {{ schedule.chiefComplaint }}
          </el-descriptions-item>
          <el-descriptions-item label="初步诊断" :span="2">
            {{ schedule.preliminaryDiagnosis }}
          </el-descriptions-item>
          <el-descriptions-item label="既往病史" :span="4">
            {{ schedule.petInfo.medicalHistory || '无特殊记录' }}
          </el-descriptions-item>
        </el-descriptions>

        <el-alert
          v-if="existingAssessment"
          type="warning"
          style="margin-top: 16px"
          :closable="false"
        >
          <template #title>
            已有评估记录，由 {{ existingAssessment.assessorName }} 于
            {{ formatTime(existingAssessment.assessmentTime) }} 完成
            （ASA {{ existingAssessment.physicalStatus }}级）
          </template>
        </el-alert>
      </el-card>

      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        class="assess-form"
      >
        <el-card class="section-card">
          <template #header>
            <div class="section-title">
              <span class="section-num">1</span>
              <strong>体格状况分级（ASA）</strong>
              <span style="margin-left: auto; color: #909399; font-size: 13px">
                美国麻醉医师协会体格状况评估标准
              </span>
            </div>
          </template>

          <div class="asa-options">
            <div
              v-for="opt in asaOptions"
              :key="opt.value"
              class="asa-option"
              :class="{
                'asa-selected': formData.physicalStatus === opt.value,
                [`asa-${opt.value.toLowerCase()}`]: true
              }"
              @click="formData.physicalStatus = opt.value"
            >
              <div class="asa-grade">ASA {{ opt.value }}</div>
              <div class="asa-title">{{ opt.title }}</div>
              <div class="asa-desc">{{ opt.desc }}</div>
              <el-icon
                v-if="formData.physicalStatus === opt.value"
                class="asa-check"
                color="#fff"
              ><Check /></el-icon>
            </div>
          </div>
        </el-card>

        <el-card class="section-card">
          <template #header>
            <div class="section-title">
              <span class="section-num">2</span>
              <strong>病史与用药</strong>
            </div>
          </template>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="过敏史">
                <el-input
                  v-model="formData.allergyHistory"
                  type="textarea"
                  :rows="3"
                  placeholder="药物、食物或其他物质过敏史"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="当前用药">
                <el-input
                  v-model="formData.currentMedication"
                  type="textarea"
                  :rows="3"
                  placeholder="近期使用的药物名称、剂量和使用时间"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="禁食时间">
                <el-select
                  v-model="formData.fastingTime"
                  placeholder="选择禁食情况"
                  style="width: 100%"
                >
                  <el-option label="禁食8小时以上，禁水2小时以上" value="禁食8小时以上，禁水2小时以上" />
                  <el-option label="禁食但未禁水" value="禁食但未禁水" />
                  <el-option label="未禁食" value="未禁食" />
                  <el-option label="急诊（未禁食）" value="急诊（未禁食）" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="评估人">
                <el-select v-model="formData.assessorId" filterable placeholder="选择麻醉医师" style="width: 100%">
                  <el-option
                    v-for="u in anesthesiologists"
                    :key="u.id"
                    :value="u.id"
                    :label="u.name"
                  />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </el-card>

        <el-card class="section-card">
          <template #header>
            <div class="section-title">
              <span class="section-num">3</span>
              <strong>麻醉方案</strong>
            </div>
          </template>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="术前用药" prop="premedicationPlan">
                <el-input
                  v-model="formData.premedicationPlan"
                  type="textarea"
                  :rows="3"
                  placeholder="如：镇静药、抗胆碱药、镇痛药等"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="麻醉方案" prop="anesthesiaPlan">
                <el-input
                  v-model="formData.anesthesiaPlan"
                  type="textarea"
                  :rows="3"
                  placeholder="诱导、维持方式及药物选择"
                />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="监护方案">
                <el-input
                  v-model="formData.monitoringPlan"
                  type="textarea"
                  :rows="2"
                  placeholder="术中监测项目，如ECG、SpO2、BP、EtCO2、体温等"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-card>

        <el-card class="section-card">
          <template #header>
            <div class="section-title">
              <span class="section-num">4</span>
              <strong>风险评估与说明</strong>
            </div>
          </template>
          <el-form-item label="风险评估" prop="riskAssessment">
            <el-input
              v-model="formData.riskAssessment"
              type="textarea"
              :rows="4"
              placeholder="详细描述该病例的麻醉风险、可能出现的并发症及应对措施"
            />
          </el-form-item>

          <el-alert
            :type="riskAlertType"
            :title="riskAlertTitle"
            :description="riskAlertDesc"
            show-icon
            :closable="false"
            style="margin-top: 12px"
          />
        </el-card>

        <div style="display: flex; justify-content: center; gap: 16px; padding: 20px 0">
          <el-button size="large" @click="$router.back()">取消</el-button>
          <el-button size="large" @click="onSaveDraft">仅保存</el-button>
          <el-button size="large" type="primary" :loading="saving" @click="onSubmit">
            完成评估并通过审批
          </el-button>
        </div>
      </el-form>
    </div>

    <el-empty v-else description="未找到相关排期信息" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useScheduleStore } from '@/stores/scheduleStore'
import { useAppStore } from '@/stores/appStore'
import type { SurgerySchedule, ScheduleStatus, Pet, AnesthesiaAssessment } from '@/types'
import { SCHEDULE_STATUS_LABELS, PET_SPECIES_LABELS, PET_GENDER_LABELS } from '@/types'
import { approveSchedule } from '@/utils/stateMachine'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Monitor, ArrowLeft, Check } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const scheduleStore = useScheduleStore()
const appStore = useAppStore()

const formRef = ref()
const saving = ref(false)
const schedule = ref<SurgerySchedule | null>(null)

const anesthesiologists = computed(() => appStore.anesthesiologists)

const existingAssessment = computed(() => schedule.value?.anesthesiaAssessment)

const asaOptions = [
  { value: 'I' as const, title: '正常健康', desc: '无全身性疾病，仅局部手术病例，年轻体健' },
  { value: 'II' as const, title: '轻度全身性疾病', desc: '轻度脱水、皮肤病、6-8周幼犬/幼猫、肥胖、早期糖尿病等' },
  { value: 'III' as const, title: '重度全身性疾病', desc: '贫血、发热、脱水、中度心脏病、肺炎等，存在一定麻醉风险' },
  { value: 'IV' as const, title: '危及生命的全身性疾病', desc: '休克、严重心衰、严重贫血、尿毒癥等，高麻醉风险' },
  { value: 'V' as const, title: '濒死状态', desc: '不手术即死亡预期，如GDT、严重创伤等，极高风险' }
]

const formData = reactive<{
  physicalStatus: AnesthesiaAssessment['physicalStatus'] | ''
  allergyHistory: string
  currentMedication: string
  fastingTime: string
  premedicationPlan: string
  anesthesiaPlan: string
  monitoringPlan: string
  riskAssessment: string
  assessorId: string
}>({
  physicalStatus: '',
  allergyHistory: '',
  currentMedication: '',
  fastingTime: '',
  premedicationPlan: '',
  anesthesiaPlan: '',
  monitoringPlan: '',
  riskAssessment: '',
  assessorId: ''
})

const formRules = {
  physicalStatus: [{ required: true, message: '请选择ASA体格分级', trigger: 'change' }],
  anesthesiaPlan: [{ required: true, message: '请填写麻醉方案', trigger: 'blur' }],
  riskAssessment: [{ required: true, message: '请填写风险评估', trigger: 'blur' }],
  assessorId: [{ required: true, message: '请选择评估人', trigger: 'change' }]
}

function petSpeciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }
function petGenderLabel(g: Pet['gender']) { return PET_GENDER_LABELS[g] }
function formatTime(iso: string) { return dayjs(iso).format('YYYY-MM-DD HH:mm') }

const scheduleStatusLabel = computed(() => {
  return schedule.value ? SCHEDULE_STATUS_LABELS[schedule.value.status as ScheduleStatus] : ''
})
const scheduleStatusType = computed((): any => {
  if (!schedule.value) return ''
  const s = schedule.value.status as ScheduleStatus
  if (s === 'completed' || s.startsWith('approved_by')) return 'success'
  if (s === 'scheduled') return 'success'
  if (s.startsWith('rejected')) return 'danger'
  if (s === 'pending_approval') return 'warning'
  if (s === 'in_progress') return 'primary'
  return 'info'
})

const riskAlertType = computed((): any => {
  switch (formData.physicalStatus) {
    case 'I': return 'success'
    case 'II': return 'success'
    case 'III': return 'warning'
    case 'IV': return 'danger'
    case 'V': return 'error'
    default: return 'info'
  }
})

const riskAlertTitle = computed(() => {
  switch (formData.physicalStatus) {
    case 'I': return '低麻醉风险'
    case 'II': return '较低麻醉风险'
    case 'III': return '中度麻醉风险'
    case 'IV': return '高度麻醉风险'
    case 'V': return '极高麻醉风险，慎重评估！'
    default: return '请先选择ASA体格分级'
  }
})

const riskAlertDesc = computed(() => {
  switch (formData.physicalStatus) {
    case 'I': return '按常规麻醉方案执行，预期麻醉过程平稳。'
    case 'II': return '术前做好评估，术中加强监护，一般可耐受麻醉。'
    case 'III': return '存在明显麻醉风险，需充分术前准备，术中密切监测，备齐急救药品。'
    case 'IV': return '建议术前纠正内环境紊乱，术中严密监测，随时准备心肺复苏，术后需ICU监护。'
    case 'V': return '麻醉风险极高，随时可能死亡，必须与畜主充分沟通并签署知情同意书后再行麻醉。'
    default: return '请先完成体格状况分级评估。'
  }
})

function buildAssessment(): AnesthesiaAssessment | null {
  if (!formData.physicalStatus) return null
  const assessor = anesthesiologists.value.find(u => u.id === formData.assessorId)
  return {
    assessorId: formData.assessorId,
    assessorName: assessor?.name || '',
    physicalStatus: formData.physicalStatus,
    allergyHistory: formData.allergyHistory || undefined,
    currentMedication: formData.currentMedication || undefined,
    fastingTime: formData.fastingTime || undefined,
    premedicationPlan: formData.premedicationPlan || undefined,
    anesthesiaPlan: formData.anesthesiaPlan,
    monitoringPlan: formData.monitoringPlan || undefined,
    riskAssessment: formData.riskAssessment,
    assessmentTime: new Date().toISOString()
  }
}

function fillFromAssessment(a: AnesthesiaAssessment) {
  formData.physicalStatus = a.physicalStatus
  formData.allergyHistory = a.allergyHistory || ''
  formData.currentMedication = a.currentMedication || ''
  formData.fastingTime = a.fastingTime || ''
  formData.premedicationPlan = a.premedicationPlan || ''
  formData.anesthesiaPlan = a.anesthesiaPlan
  formData.monitoringPlan = a.monitoringPlan || ''
  formData.riskAssessment = a.riskAssessment
  formData.assessorId = a.assessorId
}

function onSaveDraft() {
  if (!schedule.value) return
  const assessment = buildAssessment()
  if (!assessment) {
    ElMessage.warning('请完成体格分级、麻醉方案和风险评估')
    return
  }
  schedule.value.anesthesiaAssessment = assessment
  scheduleStore.updateSchedule(schedule.value)
  ElMessage.success('评估已保存到排期档案')
  router.back()
}

async function onSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    ElMessage.warning('请完整填写评估内容')
    return
  }
  if (!schedule.value) return
  const assessment = buildAssessment()
  if (!assessment) return

  try {
    await ElMessageBox.confirm(
      `完成麻醉评估后，是否同时通过该排期的「麻醉医师审批」节点？\n将推进审批流程到主任审批节点。`,
      '确认提交',
      { confirmButtonText: '完成评估并通过审批', cancelButtonText: '仅保存评估', type: 'success' }
    )
  } catch {
    onSaveDraft()
    return
  }

  saving.value = true
  try {
    schedule.value.anesthesiaAssessment = assessment
    scheduleStore.updateSchedule(schedule.value)

    if (
      schedule.value.status === 'approved_by_surgeon' ||
      schedule.value.status === 'rejected_anesthesiologist'
    ) {
      const assessor = anesthesiologists.value.find(u => u.id === formData.assessorId)
      if (assessor) {
        const user = { ...assessor, role: 'anesthesiologist' as const }
        approveSchedule(schedule.value, user, 'anesthesiologist')
      }
    }

    ElMessage.success('麻醉评估已完成，审批流程已推进')
    router.push('/approval')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  scheduleStore.loadAll()
  appStore.loadAll()
  const id = route.params.id as string
  const s = scheduleStore.schedules.find(x => x.id === id)
  if (s) {
    schedule.value = s
    if (s.anesthesiaAssessment) {
      fillFromAssessment(s.anesthesiaAssessment)
    }
    if (appStore.currentUser && appStore.currentUser.role === 'anesthesiologist' && !formData.assessorId) {
      formData.assessorId = appStore.currentUser.id
    }
    if (s.petInfo.medicalHistory && !formData.allergyHistory) {
      formData.allergyHistory = s.petInfo.medicalHistory
    }
  }
})
</script>

<style scoped>
.assess-container {
  max-width: 1200px;
  margin: 0 auto;
}

.info-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
}

.section-card {
  margin-bottom: 20px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
}

.section-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #67c23a, #409eff);
  color: #fff;
  font-weight: 700;
  font-size: 14px;
}

.asa-options {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
}

.asa-option {
  position: relative;
  padding: 16px 12px;
  border: 2px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  background: #fafafa;
}

.asa-option:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.asa-selected {
  color: #fff;
  border-color: transparent;
}

.asa-selected.asa-i { background: linear-gradient(135deg, #67c23a, #85ce61); }
.asa-selected.asa-ii { background: linear-gradient(135deg, #409eff, #66b1ff); }
.asa-selected.asa-iii { background: linear-gradient(135deg, #e6a23c, #ebb563); }
.asa-selected.asa-iv { background: linear-gradient(135deg, #f56c6c, #f78989); }
.asa-selected.asa-v { background: linear-gradient(135deg, #c00, #900); }

.asa-grade {
  font-size: 22px;
  font-weight: 800;
  margin-bottom: 4px;
}

.asa-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 6px;
}

.asa-desc {
  font-size: 12px;
  line-height: 1.5;
  opacity: 0.9;
}

.asa-check {
  position: absolute;
  top: 8px;
  right: 8px;
  font-size: 20px;
}
</style>
