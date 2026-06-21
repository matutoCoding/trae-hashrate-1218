<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useScheduleStore } from '@/stores/scheduleStore'
import { useWaitlistStore } from '@/stores/waitlistStore'
import { useAppStore } from '@/stores/appStore'
import { ElNotification } from 'element-plus'
import dayjs from 'dayjs'

const scheduleStore = useScheduleStore()
const waitlistStore = useWaitlistStore()
const appStore = useAppStore()

onMounted(() => {
  scheduleStore.loadAll()
  waitlistStore.load()
  appStore.loadAll()

  if (!appStore.currentUser) {
    const admin = appStore.users.find(u => u.role === 'admin')
    appStore.setCurrentUser(admin || appStore.users[0])
  }

  setInterval(() => {
    const released = scheduleStore.checkTimeouts()
    released.forEach(id => {
      const s = scheduleStore.schedules.find(x => x.id === id)
      if (s) {
        ElNotification.warning({
          title: '超时自动释放',
          message: `${s.scheduleNo} 因超时未签到已自动释放，${s.petInfo.name} - ${s.surgeryTypeName}`,
          duration: 6000
        })
      }
    })

    const expired = waitlistStore.checkNotificationTimeouts()
    expired.forEach(id => {
      const w = waitlistStore.items.find(x => x.id === id)
      if (w) {
        ElNotification.info({
          title: '候补通知超时',
          message: `${w.waitlistNo} ${w.petInfo.name} 未在规定时间内确认，已重新回到候排队列`,
          duration: 5000
        })
      }
    })
  }, 30000)
})
</script>

<style lang="scss">
html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
</style>
