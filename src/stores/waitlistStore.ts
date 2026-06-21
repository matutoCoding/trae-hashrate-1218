import { defineStore } from 'pinia'
import type { WaitlistItem, SurgerySchedule } from '@/types'
import { waitlistRepository, scheduleRepository, userRepository, surgeryTypeRepository } from '@/utils/storage'
import { generateId, generateWaitlistNo, generateScheduleNo } from '@/utils/storage'
import { createSystemNotification } from '@/utils/stateMachine'
import { useScheduleStore } from './scheduleStore'

export const useWaitlistStore = defineStore('waitlist', {
  state: () => ({
    items: [] as WaitlistItem[],
    notificationTimeoutMinutes: 60
  }),

  getters: {
    waitingItems(state) {
      return state.items
        .filter(w => w.status === 'waiting' || w.status === 'notified')
        .sort((a, b) => {
          const priorityOrder = { emergency: 0, urgent: 1, normal: 2 }
          if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[a.priority] - priorityOrder[b.priority]
          }
          const aTime = a.enqueuedAt || a.createdAt
          const bTime = b.enqueuedAt || b.createdAt
          return aTime.localeCompare(bTime)
        })
    },

    waitingCount(): number {
      return this.waitingItems.length
    },

    getItemById(state) {
      return (id: string) => state.items.find(w => w.id === id)
    }
  },

  actions: {
    load() {
      this.items = waitlistRepository.findAll()
    },

    add(item: Omit<WaitlistItem, 'id' | 'waitlistNo' | 'queuePosition' | 'status' | 'createdAt' | 'updatedAt' | 'enqueuedAt'>): WaitlistItem {
      const now = new Date().toISOString()
      const newItem: WaitlistItem = {
        ...item,
        id: generateId(),
        waitlistNo: generateWaitlistNo(),
        queuePosition: 0,
        status: 'waiting',
        createdAt: now,
        enqueuedAt: now,
        updatedAt: now
      }
      const saved = waitlistRepository.save(newItem)
      waitlistRepository.updatePositions()
      this.load()
      return saved
    },

    update(item: WaitlistItem): WaitlistItem {
      const saved = waitlistRepository.save(item)
      this.load()
      return saved
    },

    delete(id: string): boolean {
      const result = waitlistRepository.delete(id)
      waitlistRepository.updatePositions()
      this.load()
      return result
    },

    cancel(id: string, reason?: string): WaitlistItem | null {
      const item = waitlistRepository.findById(id)
      if (!item) return null
      item.status = 'cancelled'
      if (reason) {
        (item as any).cancelReason = reason
      }
      const saved = waitlistRepository.save(item)
      waitlistRepository.updatePositions()
      this.load()
      return saved
    },

    notify(id: string): WaitlistItem | null {
      const item = waitlistRepository.findById(id)
      if (!item || (item.status !== 'waiting' && item.status !== 'notified' && item.status !== 'scheduled')) return null

      const now = new Date()
      const deadline = new Date(now.getTime() + this.notificationTimeoutMinutes * 60 * 1000)

      item.status = 'notified'
      item.notifiedAt = now.toISOString()
      item.notificationDeadline = deadline.toISOString()

      createSystemNotification(
        'waitlist',
        '候补补位通知',
        `${item.waitlistNo} 候补宠物 ${item.petInfo.name} 可进行排期，请在 ${deadline.toLocaleTimeString()} 前确认`,
        item.id,
        'waitlist'
      )

      const saved = waitlistRepository.save(item)
      waitlistRepository.updatePositions()
      this.load()
      return saved
    },

    requeue(id: string): WaitlistItem | null {
      const item = waitlistRepository.findById(id)
      if (!item) return null

      const now = new Date().toISOString()
      item.status = 'waiting'
      item.notifiedAt = undefined
      item.notificationDeadline = undefined
      item.enqueuedAt = now
      item.updatedAt = now

      const saved = waitlistRepository.save(item)
      waitlistRepository.updatePositions()
      this.load()
      return saved
    },

    confirm(id: string, tableId: string, date: string, startTime: string, endTime: string): { waitlist: WaitlistItem | null; schedule: SurgerySchedule | null } {
      const item = waitlistRepository.findById(id)
      if (!item || (item.status !== 'notified' && item.status !== 'waiting')) {
        return { waitlist: null, schedule: null }
      }

      const scheduleStore = useScheduleStore()
      const conflict = scheduleStore.checkTimeConflict(tableId, date, startTime, endTime)
      if (conflict) {
        return { waitlist: null, schedule: null }
      }

      const surgeryType = surgeryTypeRepository.findById(item.surgeryTypeId)
      const duration = surgeryType?.estimatedDuration || 60
      const surgeons = userRepository.findByRole('surgeon')
      const surgeon = surgeons.find(s => s.id === item.surgeonId) || surgeons[0]

      const scheduleData = {
        surgeryTypeId: item.surgeryTypeId,
        surgeryTypeName: item.surgeryTypeName,
        petId: item.petId,
        petInfo: item.petInfo,
        operatingTableId: tableId,
        operatingTableName: scheduleStore.activeTables.find(t => t.id === tableId)?.name || '',
        surgeonId: surgeon?.id || '',
        surgeonName: surgeon?.name || '',
        scheduledDate: date,
        startTime,
        endTime,
        estimatedDuration: duration,
        checkInDeadline: new Date(`${date}T${startTime}:00`).toISOString(),
        status: 'pending_approval' as const,
        priority: item.priority,
        chiefComplaint: item.reason,
        preliminaryDiagnosis: item.reason,
        surgicalPlan: '候补补位排期',
        currentApprovalNode: 'surgeon' as const,
        isFromWaitlist: true,
        sourceWaitlistId: item.id,
        notes: `来源候补：${item.waitlistNo}`
      }

      const newSchedule = scheduleStore.addSchedule(scheduleData)

      item.status = 'scheduled'
      item.scheduledScheduleId = newSchedule.id
      const saved = waitlistRepository.save(item)
      waitlistRepository.updatePositions()
      this.load()

      return { waitlist: saved, schedule: newSchedule }
    },

    checkNotificationTimeouts(): string[] {
      const now = new Date()
      const cancelled: string[] = []
      const notified = this.items.filter(w => w.status === 'notified')

      for (const item of notified) {
        if (!item.notificationDeadline) continue
        const deadline = new Date(item.notificationDeadline)
        if (now > deadline) {
          item.status = 'waiting'
          item.notifiedAt = undefined
          item.notificationDeadline = undefined
          waitlistRepository.save(item)
          cancelled.push(item.id)
        }
      }
      if (cancelled.length > 0) {
        waitlistRepository.updatePositions()
        this.load()
      }
      return cancelled
    },

    tryAutoAssign(tableId: string, date: string, startTime: string, endTime: string): { waitlist: WaitlistItem | null; schedule: SurgerySchedule | null } {
      const scheduleStore = useScheduleStore()
      const conflict = scheduleStore.checkTimeConflict(tableId, date, startTime, endTime)
      if (conflict) {
        return { waitlist: null, schedule: null }
      }

      const waiting = this.waitingItems
      for (const item of waiting) {
        if (item.preferredDate && item.preferredDate !== date) continue
        const notified = this.notify(item.id)
        return { waitlist: notified, schedule: null }
      }
      return { waitlist: null, schedule: null }
    }
  }
})

export const waitlistService = {
  tryAutoAssign(tableId: string, date: string, startTime: string, endTime: string) {
    const store = useWaitlistStore()
    store.load()
    return store.tryAutoAssign(tableId, date, startTime, endTime)
  }
}
