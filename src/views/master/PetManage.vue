<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><Bell /></el-icon>
          宠物档案管理
        </h2>
        <p style="color: #909399; margin-top: 6px">维护宠物基础信息</p>
      </div>
      <div style="display: flex; gap: 12px">
        <el-input
          v-model="keyword"
          placeholder="搜索名称/主人/电话"
          :prefix-icon="Search"
          clearable
          style="width: 260px"
          size="large"
        />
        <el-button type="primary" size="large" :icon="Plus" @click="showDialog()">新增宠物</el-button>
      </div>
    </div>

    <div class="card-section">
      <el-table
        :data="filteredData"
        border
        stripe
        style="width: 100%"
        empty-text="暂无宠物档案"
      >
        <el-table-column label="编号" width="100">
          <template #default="{ $index }">#{{ $index + 1 }}</template>
        </el-table-column>
        <el-table-column label="宠物信息" width="220">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 10px">
              <el-avatar :size="40" style="background: linear-gradient(135deg, #66b1ff, #67c23a); font-size: 20px">
                🐾
              </el-avatar>
              <div>
                <div style="font-weight: 600">{{ row.name }}</div>
                <div style="font-size: 12px; color: #909399">
                  {{ speciesLabel(row.species) }} · {{ row.breed }}
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="年龄" width="100">
          <template #default="{ row }">
            {{ row.age }}{{ row.ageUnit === 'year' ? '岁' : '月' }}
          </template>
        </el-table-column>
        <el-table-column label="性别" width="120">
          <template #default="{ row }">
            <el-tag :type="genderTagType(row.gender)" effect="light" size="small">
              {{ genderLabel(row.gender) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="weight" label="体重(kg)" width="100" />
        <el-table-column label="主人信息" width="200">
          <template #default="{ row }">
            <div style="font-weight: 500">{{ row.ownerName }}</div>
            <div style="font-size: 12px; color: #909399">{{ row.ownerPhone }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="medicalHistory" label="病史" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.medicalHistory">{{ row.medicalHistory }}</span>
            <span v-else style="color: #c0c4cc">无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDialog(row)">编辑</el-button>
            <el-button size="small" link type="primary" @click="viewHistory(row)">病历</el-button>
            <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑宠物档案' : '新增宠物档案'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="90px"
      >
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="宠物名" prop="name">
              <el-input v-model="formData.name" placeholder="请输入宠物名称" maxlength="30" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="种类" prop="species">
              <el-select v-model="formData.species" placeholder="选择种类" style="width: 100%">
                <el-option label="犬" value="dog" />
                <el-option label="猫" value="cat" />
                <el-option label="兔" value="rabbit" />
                <el-option label="鸟" value="bird" />
                <el-option label="其他" value="other" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="品种" prop="breed">
              <el-input v-model="formData.breed" placeholder="如：金毛犬、英短" />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="年龄" prop="age">
              <el-input-number
                v-model="formData.age"
                :min="0"
                :max="50"
                :precision="1"
                :step="0.5"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="单位" prop="ageUnit">
              <el-select v-model="formData.ageUnit" style="width: 100%">
                <el-option label="岁" value="year" />
                <el-option label="月" value="month" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="性别" prop="gender">
              <el-select v-model="formData.gender" placeholder="选择性别" style="width: 100%">
                <el-option label="公" value="male" />
                <el-option label="母" value="female" />
                <el-option label="公（已绝育）" value="neutered_male" />
                <el-option label="母（已绝育）" value="spayed_female" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="体重(kg)" prop="weight">
              <el-input-number
                v-model="formData.weight"
                :min="0"
                :precision="2"
                :step="0.1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="主人姓名" prop="ownerName">
              <el-input v-model="formData.ownerName" placeholder="主人姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="ownerPhone">
              <el-input v-model="formData.ownerPhone" placeholder="手机号码" maxlength="11" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="病史">
              <el-input
                v-model="formData.medicalHistory"
                type="textarea"
                :rows="3"
                placeholder="疫苗、过敏史、既往病史等"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useAppStore } from '@/stores/appStore'
import type { Pet } from '@/types'
import { PET_SPECIES_LABELS, PET_GENDER_LABELS } from '@/types'
import { generateId } from '@/utils/storage'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Bell } from '@element-plus/icons-vue'

const appStore = useAppStore()

const keyword = ref('')
const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const editingPet = ref<Pet | null>(null)

const pets = computed(() => appStore.pets)

const filteredData = computed(() => {
  if (!keyword.value) return pets.value
  const kw = keyword.value.toLowerCase()
  return pets.value.filter(p =>
    p.name.toLowerCase().includes(kw) ||
    p.ownerName.toLowerCase().includes(kw) ||
    p.ownerPhone.includes(kw) ||
    p.breed.toLowerCase().includes(kw)
  )
})

const isEdit = computed(() => !!editingPet.value)

const emptyForm = () => ({
  name: '',
  species: 'dog' as Pet['species'],
  breed: '',
  age: 1,
  ageUnit: 'year' as Pet['ageUnit'],
  gender: 'male' as Pet['gender'],
  weight: 0,
  ownerName: '',
  ownerPhone: '',
  medicalHistory: ''
})

const formData = reactive<any>(emptyForm())

const formRules = {
  name: [{ required: true, message: '请输入宠物名称', trigger: 'blur' }],
  species: [{ required: true, message: '请选择种类', trigger: 'change' }],
  breed: [{ required: true, message: '请输入品种', trigger: 'blur' }],
  age: [{ required: true, message: '请输入年龄', trigger: 'blur' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  weight: [{ required: true, message: '请输入体重', trigger: 'blur' }],
  ownerName: [{ required: true, message: '请输入主人姓名', trigger: 'blur' }],
  ownerPhone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ]
}

function speciesLabel(s: Pet['species']) { return PET_SPECIES_LABELS[s] }
function genderLabel(g: Pet['gender']) { return PET_GENDER_LABELS[g] }
function genderTagType(g: Pet['gender']): any {
  if (g === 'male' || g === 'neutered_male') return 'primary'
  return 'danger'
}

function resetForm() {
  Object.assign(formData, emptyForm())
}

function showDialog(pet?: Pet) {
  editingPet.value = pet || null
  if (pet) {
    Object.assign(formData, { ...pet })
  } else {
    resetForm()
  }
  dialogVisible.value = true
}

function viewHistory(pet: Pet) {
  ElMessage.info(`查看 ${pet.name} 的完整病历功能：可扩展为完整病历模块`)
}

async function onSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    if (editingPet.value) {
      const updated: Pet = { ...editingPet.value, ...formData }
      appStore.updatePet(updated)
      ElMessage.success('档案已更新')
    } else {
      appStore.addPet({ ...formData })
      ElMessage.success('已创建宠物档案')
    }
    dialogVisible.value = false
  } finally {
    saving.value = false
  }
}

async function handleDelete(pet: Pet) {
  try {
    await ElMessageBox.confirm(`确认删除宠物「${pet.name}」的档案？`, '删除确认', {
      type: 'warning', confirmButtonText: '确定删除'
    })
    appStore.deletePet(pet.id)
    ElMessage.success('已删除')
  } catch { /* cancelled */ }
}

onMounted(() => {
  appStore.loadPets()
})
</script>
