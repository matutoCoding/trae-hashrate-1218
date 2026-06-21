<template>
  <el-container class="main-layout">
    <el-aside width="240px" class="sidebar">
      <div class="logo-area">
        <el-icon :size="28" color="#fff"><Medical /></el-icon>
        <span class="logo-text">宠物手术排台</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        class="sidebar-menu"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <el-sub-menu index="schedule">
          <template #title>
            <el-icon><Calendar /></el-icon>
            <span>手术排期</span>
          </template>
          <el-menu-item index="/schedule/board">
            <el-icon><View /></el-icon>
            <span>排台看板</span>
          </el-menu-item>
          <el-menu-item index="/schedule/manage">
            <el-icon><List /></el-icon>
            <span>排期管理</span>
          </el-menu-item>
          <el-menu-item index="/schedule/tables">
            <el-icon><OfficeBuilding /></el-icon>
            <span>手术台管理</span>
          </el-menu-item>
        </el-sub-menu>

        <el-menu-item index="/waitlist">
          <el-icon><UserFilled /></el-icon>
          <span>候补补位</span>
          <el-badge
            v-if="waitlistCount > 0"
            :value="waitlistCount"
            class="menu-badge"
            type="warning"
          />
        </el-menu-item>

        <el-menu-item index="/approval">
          <el-icon><Stamp /></el-icon>
          <span>多级审批</span>
          <el-badge
            v-if="approvalCount > 0"
            :value="approvalCount"
            class="menu-badge"
            type="danger"
          />
        </el-menu-item>

        <el-sub-menu index="record">
          <template #title>
            <el-icon><Document /></el-icon>
            <span>手术登记</span>
          </template>
          <el-menu-item index="/record/new">
            <el-icon><DocumentAdd /></el-icon>
            <span>新建手术档案</span>
          </el-menu-item>
          <el-menu-item index="/record/list">
            <el-icon><Tickets /></el-icon>
            <span>手术档案列表</span>
          </el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="master">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>基础档案</span>
          </template>
          <el-menu-item index="/pets">
            <el-icon><Bell /></el-icon>
            <span>宠物档案</span>
          </el-menu-item>
          <el-menu-item index="/surgery-types">
            <el-icon><CollectionTag /></el-icon>
            <span>手术类型</span>
          </el-menu-item>
          <el-menu-item index="/users">
            <el-icon><Avatar /></el-icon>
            <span>人员管理</span>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentRoute.meta.title">
              {{ currentRoute.meta.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-date-picker
            v-model="today"
            type="date"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :editable="false"
            style="margin-right: 16px"
          />
          <el-popover
            placement="bottom-end"
            :width="380"
            trigger="click"
            popper-class="notification-popover"
          >
            <template #reference>
              <el-badge :value="unreadCount" :max="99" type="danger" class="notification-badge">
                <el-button circle :icon="Bell" style="margin-right: 16px" />
              </el-badge>
            </template>
            <div class="notification-panel">
              <div class="notification-header">
                <span class="notification-title">消息通知</span>
                <el-button link type="primary" size="small" @click="markAllRead">全部已读</el-button>
              </div>
              <el-scrollbar max-height="400px">
                <div
                  v-for="n in notifications.slice(0, 20)"
                  :key="n.id"
                  class="notification-item"
                  :class="{ unread: !n.read }"
                  @click="readNotification(n.id)"
                >
                  <div class="notification-item-header">
                    <el-tag
                      :type="notificationTypeTag(n.type)"
                      size="small"
                      effect="light"
                    >
                      {{ notificationTypeLabel(n.type) }}
                    </el-tag>
                    <span class="notification-time">{{ formatTime(n.createdAt) }}</span>
                  </div>
                  <div class="notification-item-title">{{ n.title }}</div>
                  <div class="notification-item-content">{{ n.content }}</div>
                </div>
                <el-empty v-if="notifications.length === 0" description="暂无消息" />
              </el-scrollbar>
            </div>
          </el-popover>
          <el-dropdown trigger="click" @command="handleUserCommand">
            <span class="user-info">
              <el-avatar :size="32" style="background-color: #409EFF">
                {{ currentUser?.name?.charAt(0) || 'U' }}
              </el-avatar>
              <span class="user-name">{{ currentUser?.name }}</span>
              <el-tag :type="roleTagType(currentUser?.role)" effect="light" size="small">
                {{ roleLabel(currentUser?.role) }}
              </el-tag>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>个人信息
                </el-dropdown-item>
                <el-dropdown-item divided command="switch">
                  <el-icon><SwitchButton /></el-icon>切换身份
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>

    <el-dialog v-model="roleSwitchVisible" title="切换当前身份" width="400px">
      <el-radio-group v-model="selectedRole" size="large" style="width: 100%">
        <el-radio
          v-for="u in switchableUsers"
          :key="u.id"
          :value="u.id"
          style="display: block; margin-bottom: 12px; padding: 12px; border: 1px solid #ebeef5; border-radius: 6px"
        >
          <div>
            <strong>{{ u.name }}</strong>
            <el-tag :type="roleTagType(u.role)" size="small" style="margin-left: 8px">
              {{ roleLabel(u.role) }}
            </el-tag>
          </div>
          <div style="color: #909399; font-size: 12px; margin-top: 4px">{{ u.phone || '' }}</div>
        </el-radio>
      </el-radio-group>
      <template #footer>
        <el-button @click="roleSwitchVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSwitchRole">确认切换</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/appStore'
import { useScheduleStore } from '@/stores/scheduleStore'
import { useWaitlistStore } from '@/stores/waitlistStore'
import { Bell } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { User, Notification, ApprovalNode } from '@/types'
import { getPendingStatusesByNode } from '@/utils/stateMachine'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const scheduleStore = useScheduleStore()
const waitlistStore = useWaitlistStore()

const today = ref(dayjs().format('YYYY-MM-DD'))
const roleSwitchVisible = ref(false)
const selectedRole = ref('')

const currentRoute = computed(() => route)
const activeMenu = computed(() => route.path)
const currentUser = computed(() => appStore.currentUser)
const notifications = computed(() => appStore.notifications)
const unreadCount = computed(() => appStore.unreadCount)

const waitlistCount = computed(() => waitlistStore.waitingCount)

const approvalCount = computed(() => {
  const role = currentUser.value?.role
  if (!role) return 0
  const roleNodeMap: Record<string, ApprovalNode> = {
    surgeon: 'surgeon',
    anesthesiologist: 'anesthesiologist',
    director: 'director'
  }
  const node = roleNodeMap[role] || null
  const statuses = getPendingStatusesByNode(node)
  return scheduleStore.schedules.filter(s => statuses.includes(s.status)).length
})

const switchableUsers = computed(() => appStore.users.filter(u => u.active))

function readNotification(id: string) {
  appStore.markNotificationRead(id)
}

function markAllRead() {
  appStore.markAllNotificationsRead()
}

function notificationTypeTag(type: Notification['type']) {
  switch (type) {
    case 'approval': return 'danger'
    case 'waitlist': return 'warning'
    case 'timeout': return 'info'
    default: return ''
  }
}

function notificationTypeLabel(type: Notification['type']) {
  switch (type) {
    case 'approval': return '审批'
    case 'waitlist': return '候补'
    case 'timeout': return '超时'
    default: return '系统'
  }
}

function formatTime(iso: string) {
  return dayjs(iso).format('MM-DD HH:mm')
}

function roleLabel(role?: User['role']) {
  const map: Record<string, string> = {
    surgeon: '主刀医生',
    anesthesiologist: '麻醉医师',
    director: '科室主任',
    receptionist: '前台接待',
    admin: '系统管理员'
  }
  return role ? map[role] || role : ''
}

function roleTagType(role?: User['role']) {
  const map: Record<string, string> = {
    surgeon: 'primary',
    anesthesiologist: 'success',
    director: 'danger',
    receptionist: 'warning',
    admin: 'info'
  }
  return (role ? map[role] : '') as any
}

function handleUserCommand(cmd: string) {
  if (cmd === 'switch') {
    selectedRole.value = currentUser.value?.id || ''
    roleSwitchVisible.value = true
  } else if (cmd === 'profile') {
    ElMessage.info('个人信息功能开发中')
  }
}

function confirmSwitchRole() {
  const user = appStore.users.find(u => u.id === selectedRole.value)
  if (user) {
    appStore.setCurrentUser(user)
    roleSwitchVisible.value = false
    ElMessage.success(`已切换到：${user.name}（${roleLabel(user.role)}）`)
  }
}
</script>

<style scoped>
.main-layout {
  height: 100vh;
}

.sidebar {
  background-color: #304156;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.logo-area {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background-color: #2b3648;
  border-bottom: 1px solid #1f2d3d;
}

.logo-text {
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 1px;
}

.sidebar-menu {
  flex: 1;
  border-right: none !important;
}

.sidebar-menu :deep(.el-menu-item),
.sidebar-menu :deep(.el-sub-menu__title) {
  height: 50px;
  line-height: 50px;
}

.menu-badge {
  margin-left: auto !important;
}

.header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 60px !important;
}

.header-right {
  display: flex;
  align-items: center;
}

.notification-badge {
  margin-right: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 0 8px;
}

.user-name {
  font-size: 14px;
  color: #303133;
}

.main-content {
  background-color: #f0f2f5;
  overflow: auto;
  padding: 20px !important;
}

.notification-panel {
  padding: 0;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #ebeef5;
}

.notification-title {
  font-weight: 600;
  font-size: 15px;
}

.notification-item {
  padding: 12px 16px;
  border-bottom: 1px solid #f5f7fa;
  cursor: pointer;
  transition: background-color 0.2s;
}

.notification-item:hover {
  background-color: #f5f7fa;
}

.notification-item.unread {
  background-color: #ecf5ff;
}

.notification-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.notification-time {
  font-size: 12px;
  color: #909399;
}

.notification-item-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.notification-item-content {
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
