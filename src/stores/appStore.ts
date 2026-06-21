import { defineStore } from 'pinia'
import type { User, Notification, Pet, SurgeryType, SurgeryRecord } from '@/types'
import { userRepository, notificationRepository, petRepository, surgeryTypeRepository, surgeryRecordRepository } from '@/utils/storage'
import { generateId } from '@/utils/storage'

export const useAppStore = defineStore('app', {
  state: () => ({
    currentUser: null as User | null,
    users: [] as User[],
    notifications: [] as Notification[],
    pets: [] as Pet[],
    surgeryTypes: [] as SurgeryType[],
    records: [] as SurgeryRecord[],
    systemStartTime: new Date().toISOString()
  }),

  getters: {
    unreadCount(state): number {
      return state.notifications.filter(n => !n.read).length
    },

    unreadByRole(state) {
      return (role: string) => state.notifications.filter(n =>
        !n.read && (!n.recipientRole || n.recipientRole === role)
      )
    },

    surgeons(state): User[] {
      return state.users.filter(u => u.role === 'surgeon' && u.active)
    },

    anesthesiologists(state): User[] {
      return state.users.filter(u => u.role === 'anesthesiologist' && u.active)
    },

    directors(state): User[] {
      return state.users.filter(u => u.role === 'director' && u.active)
    }
  },

  actions: {
    loadUsers() {
      this.users = userRepository.findAll()
    },

    loadNotifications() {
      this.notifications = notificationRepository.findAll()
    },

    loadPets() {
      this.pets = petRepository.findAll()
    },

    loadSurgeryTypes() {
      this.surgeryTypes = surgeryTypeRepository.findAll()
    },

    loadRecords() {
      this.records = surgeryRecordRepository.findAll()
    },

    loadAll() {
      this.loadUsers()
      this.loadNotifications()
      this.loadPets()
      this.loadSurgeryTypes()
      this.loadRecords()
    },

    setCurrentUser(user: User | null) {
      this.currentUser = user
    },

    addUser(user: Omit<User, 'id'>): User {
      const newUser: User = { ...user, id: generateId() }
      const saved = userRepository.save(newUser)
      this.loadUsers()
      return saved
    },

    updateUser(user: User): User {
      const saved = userRepository.save(user)
      this.loadUsers()
      return saved
    },

    deleteUser(id: string): boolean {
      const result = userRepository.delete(id)
      this.loadUsers()
      return result
    },

    addPet(pet: Omit<Pet, 'id'>): Pet {
      const newPet: Pet = { ...pet, id: generateId() }
      const saved = petRepository.save(newPet)
      this.loadPets()
      return saved
    },

    updatePet(pet: Pet): Pet {
      const saved = petRepository.save(pet)
      this.loadPets()
      return saved
    },

    deletePet(id: string): boolean {
      const result = petRepository.delete(id)
      this.loadPets()
      return result
    },

    addSurgeryType(type: Omit<SurgeryType, 'id'>): SurgeryType {
      const newType: SurgeryType = { ...type, id: generateId() }
      const saved = surgeryTypeRepository.save(newType)
      this.loadSurgeryTypes()
      return saved
    },

    updateSurgeryType(type: SurgeryType): SurgeryType {
      const saved = surgeryTypeRepository.save(type)
      this.loadSurgeryTypes()
      return saved
    },

    deleteSurgeryType(id: string): boolean {
      const result = surgeryTypeRepository.delete(id)
      this.loadSurgeryTypes()
      return result
    },

    addRecord(record: Omit<SurgeryRecord, 'id'>): SurgeryRecord {
      const newRecord: SurgeryRecord = { ...record, id: generateId() }
      const saved = surgeryRecordRepository.save(newRecord)
      this.loadRecords()
      return saved
    },

    updateRecord(record: SurgeryRecord): SurgeryRecord {
      const saved = surgeryRecordRepository.save(record)
      this.loadRecords()
      return saved
    },

    markNotificationRead(id: string) {
      notificationRepository.markAsRead(id)
      this.loadNotifications()
    },

    markAllNotificationsRead() {
      notificationRepository.markAllAsRead()
      this.loadNotifications()
    },

    addNotification(notification: Omit<Notification, 'id' | 'read' | 'createdAt'>): Notification {
      const newNotification: Notification = {
        ...notification,
        id: generateId(),
        read: false,
        createdAt: new Date().toISOString()
      }
      const saved = notificationRepository.save(newNotification)
      this.loadNotifications()
      return saved
    }
  }
})
