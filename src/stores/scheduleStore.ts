import { defineStore } from 'pinia'
import type { OperatingTable, SurgerySchedule } from '@/types'
import { operatingTableRepository, scheduleRepository } from '@/utils/storage'
import { generateId } from '@/utils/storage'
import { timeoutReleaseSchedule, checkInSchedule, startSurgery, completeSurgery, cancelSchedule } from '@/utils/stateMachine'
import { waitlistService } from './waitlistStore'

export const useScheduleStore = defineStore('schedule', {
  state: () => ({
    tables: [] as OperatingTable[],
    schedules: [] as SurgerySchedule[],
    timeoutMinutes: 30
  }),

  getters: {
    activeTables(state) {
      return state.tables.filter(t => t.status === 'active')
    },

    scheduledSchedules(state) {
      return state.schedules.filter(s =>
        s.status === 'scheduled' ||
        s.status === 'checked_in' ||
        s.status === 'in_progress'
      )
    },

    pendingApprovalSchedules(state) {
      return state.schedules.filter(s =>
        s.status.startsWith('pending') ||
        s.status.startsWith('approved_by_') ||
        s.status.startsWith('rejected_')
      )
    },

    getSchedulesByDate(state) {
      return (date: string) => state.schedules.filter(s => s.scheduledDate === date)
    },

    getSchedulesByTableAndDate(state) {
      return (tableId: string, date: string) =>
        state.schedules.filter(
          s => s.operatingTableId === tableId &&
            s.scheduledDate === date &&
            s.status !== 'cancelled' &&
            s.status !== 'timeout_released'
        )
    }
  },

  actions: {
    loadTables() {
      this.tables = operatingTableRepository.findAll()
    },

    loadSchedules() {
      this.schedules = scheduleRepository.findAll()
    },

    loadAll() {
      this.loadTables()
      this.loadSchedules()
    },

    addTable(table: Omit<OperatingTable, 'id' | 'createdAt'>): OperatingTable {
      const newTable: OperatingTable = {
        ...table,
        id: generateId(),
        createdAt: new Date().toISOString()
      }
      const saved = operatingTableRepository.save(newTable)
      this.loadTables()
      return saved
    },

    updateTable(table: OperatingTable): OperatingTable {
      const saved = operatingTableRepository.save(table)
      this.loadTables()
      return saved
    },

    deleteTable(id: string): boolean {
      const result = operatingTableRepository.delete(id)
      this.loadTables()
      return result
    },

    addSchedule(schedule: Omit<SurgerySchedule, 'id' | 'scheduleNo' | 'createdAt' | 'updatedAt' | 'approvals'>): SurgerySchedule {
      const date = new Date()
      const prefix = 'SS' + date.getFullYear().toString() +
        (date.getMonth() + 1).toString().padStart(2, '0') +
        date.getDate().toString().padStart(2, '0')
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
      const scheduleNo = prefix + random

      const newSchedule: SurgerySchedule = {
        ...schedule,
        id: generateId(),
        scheduleNo,
        approvals: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      const saved = scheduleRepository.save(newSchedule)
      this.loadSchedules()
      return saved
    },

    updateSchedule(schedule: SurgerySchedule): SurgerySchedule {
      const saved = scheduleRepository.save(schedule)
      this.loadSchedules()
      return saved
    },

    deleteSchedule(id: string): boolean {
      const result = scheduleRepository.delete(id)
      this.loadSchedules()
      return result
    },

    checkIn(scheduleId: string): SurgerySchedule | null {
      const result = checkInSchedule(scheduleId)
      this.loadSchedules()
      return result
    },

    startSurgery(scheduleId: string): SurgerySchedule | null {
      const result = startSurgery(scheduleId)
      this.loadSchedules()
      return result
    },

    completeSurgery(scheduleId: string): SurgerySchedule | null {
      const result = completeSurgery(scheduleId)
      this.loadSchedules()
      return result
    },

    cancelSchedule(scheduleId: string, reason?: string): SurgerySchedule | null {
      const result = cancelSchedule(scheduleId, reason)
      this.loadSchedules()
      if (result) {
        this.tryFillFromWaitlist(result.operatingTableId, result.scheduledDate, result.startTime, result.endTime)
      }
      return result
    },

    timeoutRelease(scheduleId: string): SurgerySchedule | null {
      const schedule = scheduleRepository.findById(scheduleId)
      const result = timeoutReleaseSchedule(scheduleId)
      this.loadSchedules()
      if (result && schedule) {
        this.tryFillFromWaitlist(schedule.operatingTableId, schedule.scheduledDate, schedule.startTime, schedule.endTime)
      }
      return result
    },

    tryFillFromWaitlist(tableId: string, date: string, startTime: string, endTime: string) {
      waitlistService.tryAutoAssign(tableId, date, startTime, endTime)
    },

    checkTimeouts(): string[] {
      const now = new Date()
      const released: string[] = []
      const pending = this.scheduledSchedules.filter(s => s.status === 'scheduled')

      for (const schedule of pending) {
        if (!schedule.checkInDeadline) continue
        const deadline = new Date(schedule.checkInDeadline)
        if (now > deadline) {
          const result = this.timeoutRelease(schedule.id)
          if (result) {
            released.push(schedule.id)
          }
        }
      }
      return released
    },

    checkTimeConflict(
      tableId: string,
      date: string,
      startTime: string,
      endTime: string,
      excludeScheduleId?: string
    ): SurgerySchedule | null {
      const existing = this.getSchedulesByTableAndDate(tableId, date)
      for (const s of existing) {
        if (excludeScheduleId && s.id === excludeScheduleId) continue
        if (startTime < s.endTime && endTime > s.startTime) {
          return s
        }
      }
      return null
    }
  }
})
