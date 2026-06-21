<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><CollectionTag /></el-icon>
          手术类型管理
        </h2>
        <p style="color: #909399; margin-top: 6px">维护手术类型分类和预计时长</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="showDialog()">
        新增手术类型
      </el-button>
    </div>

    <div class="card-section">
      <el-table :data="surgeryTypes" border stripe style="width: 100%" empty-text="暂无手术类型">
        <el-table-column prop="name" label="名称" width="200" />
        <el-table-column prop="category" label="分类" width="160">
          <template #default="{ row }">
            <el-tag :type="categoryTagType(row.category)" effect="light">{{ row.category }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="estimatedDuration" label="预计时长" width="120" align="center">
          <template #default="{ row }">约 {{ row.estimatedDuration }} 分钟</template>
        </el-table-column>
        <el-table-column prop="description" label="说明" min-width="300" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.description">{{ row.description }}</span>
            <span v-else style="color: #c0c4cc">无</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDialog(row)">编辑</el-button>
            <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑手术类型' : '新增手术类型'"
      width="520px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="formData.name" placeholder="如：公犬绝育术" maxlength="50" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="formData.category" filterable allow-create placeholder="选择或输入分类" style="width: 100%">
            <el-option v-for="c in categories" :key="c" :value="c" :label="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="预计时长" prop="estimatedDuration">
          <el-input-number
            v-model="formData.estimatedDuration"
            :min="15"
            :max="600"
            :step="15"
            step-strictly
            style="width: 200px"
          />
          <span style="margin-left: 8px; color: #909399; font-size: 13px">分钟</span>
        </el-form-item>
        <el-form-item label="说明">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="手术简要说明"
            maxlength="500"
          />
        </el-form-item>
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
import type { SurgeryType } from '@/types'
import { generateId } from '@/utils/storage'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, CollectionTag } from '@element-plus/icons-vue'

const appStore = useAppStore()

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const editingType = ref<SurgeryType | null>(null)

const surgeryTypes = computed(() => appStore.surgeryTypes)

const categories = [
  '常规手术', '骨科手术', '软组织手术', '泌尿系统', '消化系统',
  '眼科手术', '耳鼻喉科', '口腔手术', '肿瘤手术', '产科手术',
  '微创手术', '整形手术', '急诊手术'
]

const isEdit = computed(() => !!editingType.value)

const emptyForm = () => ({
  name: '',
  category: '常规手术',
  estimatedDuration: 60,
  description: ''
})

const formData = reactive<any>(emptyForm())

const formRules = {
  name: [{ required: true, message: '请输入手术类型名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
  estimatedDuration: [{ required: true, message: '请输入预计时长', trigger: 'blur' }]
}

function categoryTagType(cat: string): any {
  const map: Record<string, string> = {
    '常规手术': '',
    '骨科手术': 'danger',
    '软组织手术': '',
    '泌尿系统': 'warning',
    '消化系统': 'primary',
    '眼科手术': 'primary',
    '耳鼻喉科': 'warning',
    '口腔手术': '',
    '肿瘤手术': 'danger',
    '产科手术': 'success',
    '微创手术': 'primary',
    '整形手术': '',
    '急诊手术': 'danger'
  }
  return map[cat] || ''
}

function resetForm() {
  Object.assign(formData, emptyForm())
}

function showDialog(type?: SurgeryType) {
  editingType.value = type || null
  if (type) {
    Object.assign(formData, { ...type })
  } else {
    resetForm()
  }
  dialogVisible.value = true
}

async function onSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    if (editingType.value) {
      appStore.updateSurgeryType({ ...editingType.value, ...formData })
      ElMessage.success('已更新')
    } else {
      appStore.addSurgeryType({ ...formData })
      ElMessage.success('已创建')
    }
    dialogVisible.value = false
  } finally {
    saving.value = false
  }
}

async function handleDelete(type: SurgeryType) {
  try {
    await ElMessageBox.confirm(`确认删除手术类型「${type.name}」？`, '删除确认', {
      type: 'warning', confirmButtonText: '确定删除'
    })
    appStore.deleteSurgeryType(type.id)
    ElMessage.success('已删除')
  } catch { /* cancelled */ }
}

onMounted(() => {
  appStore.loadSurgeryTypes()
})
</script>
