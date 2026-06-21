<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <el-icon style="vertical-align: middle; margin-right: 8px"><Avatar /></el-icon>
          人员管理
        </h2>
        <p style="color: #909399; margin-top: 6px">管理系统用户、角色权限</p>
      </div>
      <el-button type="primary" size="large" :icon="Plus" @click="showDialog()">新增人员</el-button>
    </div>

    <div class="card-section">
      <el-table :data="users" border stripe style="width: 100%" empty-text="暂无人员">
        <el-table-column label="头像" width="70" align="center">
          <template #default="{ row }">
            <el-avatar :size="36" :style="{ background: avatarBg(row.role) }">
              {{ row.name.charAt(0) }}
            </el-avatar>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="username" label="账号" width="120" />
        <el-table-column label="角色" width="140">
          <template #default="{ row }">
            <el-tag :type="roleTagType(row.role)" effect="light">
              {{ roleLabel(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="联系电话" width="150">
          <template #default="{ row }">
            {{ row.phone || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" width="200">
          <template #default="{ row }">
            {{ row.email || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.active" type="success" effect="plain" size="small">启用</el-tag>
            <el-tag v-else type="info" effect="plain" size="small">停用</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="showDialog(row)">编辑</el-button>
            <el-button size="small" link :type="row.active ? 'warning' : 'success'" @click="toggleStatus(row)">
              {{ row.active ? '停用' : '启用' }}
            </el-button>
            <el-button size="small" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑人员' : '新增人员'"
      width="520px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="formData.name" placeholder="真实姓名" maxlength="20" />
        </el-form-item>
        <el-form-item label="账号" prop="username">
          <el-input v-model="formData.username" placeholder="登录账号" maxlength="30" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="formData.role" placeholder="选择角色" style="width: 100%">
            <el-option label="主刀医生" value="surgeon">
              <div style="display: flex; justify-content: space-between; width: 200px">
                <span>主刀医生</span>
                <el-tag type="primary" size="small">审批角色</el-tag>
              </div>
            </el-option>
            <el-option label="麻醉医师" value="anesthesiologist">
              <div style="display: flex; justify-content: space-between; width: 200px">
                <span>麻醉医师</span>
                <el-tag type="success" size="small">审批角色</el-tag>
              </div>
            </el-option>
            <el-option label="科室主任" value="director">
              <div style="display: flex; justify-content: space-between; width: 200px">
                <span>科室主任</span>
                <el-tag type="danger" size="small">审批角色</el-tag>
              </div>
            </el-option>
            <el-option label="前台接待" value="receptionist" />
            <el-option label="系统管理员" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="formData.phone" placeholder="手机号码" maxlength="11" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="formData.email" placeholder="邮箱地址" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="formData.active"
            active-text="启用"
            inactive-text="停用"
            inline-prompt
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
import type { User } from '@/types'
import { generateId } from '@/utils/storage'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Avatar } from '@element-plus/icons-vue'

const appStore = useAppStore()

const dialogVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const editingUser = ref<User | null>(null)

const users = computed(() => appStore.users)

const isEdit = computed(() => !!editingUser.value)

const emptyForm = () => ({
  name: '',
  username: '',
  role: 'surgeon' as User['role'],
  phone: '',
  email: '',
  active: true
})

const formData = reactive<any>(emptyForm())

const formRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  phone: [{ pattern: /^1[3-9]\d{9}$|^$/, message: '请输入正确的手机号', trigger: 'blur' }]
}

function roleLabel(role: User['role']) {
  const map: Record<string, string> = {
    surgeon: '主刀医生',
    anesthesiologist: '麻醉医师',
    director: '科室主任',
    receptionist: '前台接待',
    admin: '系统管理员'
  }
  return map[role] || role
}

function roleTagType(role: User['role']): any {
  const map: Record<string, string> = {
    surgeon: 'primary',
    anesthesiologist: 'success',
    director: 'danger',
    receptionist: 'warning',
    admin: 'info'
  }
  return map[role] || ''
}

function avatarBg(role: User['role']) {
  const map: Record<string, string> = {
    surgeon: '#409eff',
    anesthesiologist: '#67c23a',
    director: '#f56c6c',
    receptionist: '#e6a23c',
    admin: '#909399'
  }
  return map[role] || '#409eff'
}

function resetForm() {
  Object.assign(formData, emptyForm())
}

function showDialog(user?: User) {
  editingUser.value = user || null
  if (user) {
    Object.assign(formData, { ...user })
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
    if (editingUser.value) {
      appStore.updateUser({ ...editingUser.value, ...formData })
      ElMessage.success('已更新')
    } else {
      appStore.addUser({ ...formData })
      ElMessage.success('已创建')
    }
    dialogVisible.value = false
  } finally {
    saving.value = false
  }
}

async function toggleStatus(user: User) {
  appStore.updateUser({ ...user, active: !user.active })
  ElMessage.success(user.active ? '已停用' : '已启用')
}

async function handleDelete(user: User) {
  try {
    await ElMessageBox.confirm(`确认删除「${user.name}」的账号？`, '删除确认', {
      type: 'warning', confirmButtonText: '确定删除'
    })
    appStore.deleteUser(user.id)
    ElMessage.success('已删除')
  } catch { /* cancelled */ }
}

onMounted(() => {
  appStore.loadUsers()
})
</script>
