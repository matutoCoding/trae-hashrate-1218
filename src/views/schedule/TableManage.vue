<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><OfficeBuilding /></el-icon>
          手术台管理
        </h2>
        <p style="color: #909399; margin-top: 6px">管理手术台档案、设备配置和状态</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="showDialog()">
        新增手术台
      </el-button>
    </div>

    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6">
        <el-card shadow="hover">
          <div style="text-align: center">
            <div style="font-size: 36px; color: #67c23a; font-weight: 700">{{ activeCount }}</div>
            <div style="color: #909399; margin-top: 8px">使用中</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div style="text-align: center">
            <div style="font-size: 36px; color: #e6a23c; font-weight: 700">{{ maintenanceCount }}</div>
            <div style="color: #909399; margin-top: 8px">维护中</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div style="text-align: center">
            <div style="font-size: 36px; color: #909399; font-weight: 700">{{ disabledCount }}</div>
            <div style="color: #909399; margin-top: 8px">已停用</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div style="text-align: center">
            <div style="font-size: 36px; color: #409eff; font-weight: 700">{{ tables.length }}</div>
            <div style="color: #909399; margin-top: 8px">总计</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <div class="card-section">
      <el-table :data="tables" border stripe style="width: 100%">
        <el-table-column prop="code" label="编号" width="120" />
        <el-table-column prop="name" label="名称" width="160" />
        <el-table-column prop="location" label="位置" width="200" />
        <el-table-column label="设备配置">
          <template #default="{ row }">
            <el-tag
              v-for="eq in row.equipment"
              :key="eq"
              size="small"
              effect="plain"
              style="margin: 2px 4px 2px 0"
            >{{ eq }}</el-tag>
            <span v-if="row.equipment.length === 0" style="color: #c0c4cc">未配置</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" effect="light">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDialog(row)">编辑</el-button>
            <el-dropdown trigger="click" @command="(cmd: string) => changeStatus(row, cmd)">
              <el-button size="small" link type="warning">
                切换状态<el-icon style="margin-left: 2px"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item :disabled="row.status === 'active'" command="active">设为使用中</el-dropdown-item>
                  <el-dropdown-item :disabled="row.status === 'maintenance'" command="maintenance">设为维护中</el-dropdown-item>
                  <el-dropdown-item :disabled="row.status === 'disabled'" command="disabled">停用</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑手术台' : '新增手术台'"
      width="560px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px">
        <el-form-item label="编号" prop="code">
          <el-input v-model="formData.code" placeholder="如：OT-001" maxlength="20" />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="formData.name" placeholder="如：一号手术台" maxlength="50" />
        </el-form-item>
        <el-form-item label="位置" prop="location">
          <el-input v-model="formData.location" placeholder="如：二楼手术区A" maxlength="100" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio value="active">使用中</el-radio>
            <el-radio value="maintenance">维护中</el-radio>
            <el-radio value="disabled">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="设备配置" prop="equipment">
          <el-select
            v-model="formData.equipment"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入设备名称，回车添加"
            style="width: 100%"
          >
            <el-option v-for="eq in commonEquipment" :key="eq" :value="eq" :label="eq" />
          </el-select>
          <div style="font-size: 12px; color: #909399; margin-top: 4px">可从列表选择或直接输入新设备名</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">
          {{ isEdit ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useScheduleStore } from '@/stores/scheduleStore'
import type { OperatingTable } from '@/types'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, OfficeBuilding, ArrowDown } from '@element-plus/icons-vue'
import { generateId } from '@/utils/storage'
import dayjs from 'dayjs'

const scheduleStore = useScheduleStore()

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const editingTable = ref<OperatingTable | null>(null)

const commonEquipment = [
  '高频电刀', '心电监护仪', '麻醉呼吸机', '无影灯', '吸引器',
  '除颤仪', '呼吸机', '输液泵', '微创手术设备', '激光设备',
  '骨科动力系统', 'C型臂X光机', '超声乳化仪', '手术显微镜',
  '血气分析仪', '急救设备'
]

const tables = computed(() => scheduleStore.tables)
const activeCount = computed(() => tables.value.filter(t => t.status === 'active').length)
const maintenanceCount = computed(() => tables.value.filter(t => t.status === 'maintenance').length)
const disabledCount = computed(() => tables.value.filter(t => t.status === 'disabled').length)

const isEdit = computed(() => !!editingTable.value)

const formData = reactive({
  name: '',
  code: '',
  location: '',
  status: 'active' as OperatingTable['status'],
  equipment: [] as string[]
})

const formRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入编号', trigger: 'blur' }],
  location: [{ required: true, message: '请输入位置', trigger: 'blur' }]
}

function formatTime(iso: string) {
  return dayjs(iso).format('YYYY-MM-DD HH:mm')
}

function statusType(status: string) {
  const map: Record<string, string> = { active: 'success', maintenance: 'warning', disabled: 'info' }
  return map[status] as any
}

function statusLabel(status: string) {
  const map: Record<string, string> = { active: '使用中', maintenance: '维护中', disabled: '停用' }
  return map[status]
}

function resetForm() {
  formData.name = ''
  formData.code = `OT-${String(tables.value.length + 1).padStart(3, '0')}`
  formData.location = ''
  formData.status = 'active'
  formData.equipment = []
}

function showDialog(table?: OperatingTable) {
  editingTable.value = table || null
  if (table) {
    formData.name = table.name
    formData.code = table.code
    formData.location = table.location
    formData.status = table.status
    formData.equipment = [...table.equipment]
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

  if (editingTable.value) {
    const existing = scheduleStore.tables.find(
      t => t.code === formData.code && t.id !== editingTable.value!.id
    )
    if (existing) {
      ElMessage.error('编号已存在')
      return
    }
    const updated: OperatingTable = {
      ...editingTable.value,
      name: formData.name,
      code: formData.code,
      location: formData.location,
      status: formData.status,
      equipment: formData.equipment
    }
    scheduleStore.updateTable(updated)
    ElMessage.success('修改成功')
  } else {
    const existing = scheduleStore.tables.find(t => t.code === formData.code)
    if (existing) {
      ElMessage.error('编号已存在')
      return
    }
    scheduleStore.addTable({
      name: formData.name,
      code: formData.code,
      location: formData.location,
      status: formData.status,
      equipment: formData.equipment
    })
    ElMessage.success('创建成功')
  }
  dialogVisible.value = false
}

function changeStatus(table: OperatingTable, status: string) {
  scheduleStore.updateTable({ ...table, status: status as OperatingTable['status'] })
  ElMessage.success(`已设为「${statusLabel(status)}」`)
}

async function handleDelete(table: OperatingTable) {
  try {
    await ElMessageBox.confirm(`确定删除手术台「${table.name}」？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '确定删除',
      cancelButtonText: '取消'
    })
    scheduleStore.deleteTable(table.id)
    ElMessage.success('删除成功')
  } catch { /* cancelled */ }
}

onMounted(() => {
  scheduleStore.loadTables()
})
</script>
