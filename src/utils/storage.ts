import type {
  Pet,
  SurgeryType,
  OperatingTable,
  SurgerySchedule,
  WaitlistItem,
  User,
  Notification,
  SurgeryRecord
} from '@/types'
import { v4 as uuidv4 } from 'uuid'

const STORAGE_KEYS = {
  PETS: 'pets',
  SURGERY_TYPES: 'surgery_types',
  OPERATING_TABLES: 'operating_tables',
  SCHEDULES: 'surgery_schedules',
  WAITLIST: 'waitlist',
  USERS: 'users',
  NOTIFICATIONS: 'notifications',
  SURGERY_RECORDS: 'surgery_records',
  INITIALIZED: 'initialized'
}

export function generateId(): string {
  return uuidv4()
}

export function generateScheduleNo(): string {
  const date = new Date()
  const prefix = 'SS' + date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, '0') +
    date.getDate().toString().padStart(2, '0')
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return prefix + random
}

export function generateWaitlistNo(): string {
  const date = new Date()
  const prefix = 'WL' + date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, '0') +
    date.getDate().toString().padStart(2, '0')
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return prefix + random
}

function readFromStorage<T>(key: string): T[] {
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

function writeToStorage<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data))
}

export const petRepository = {
  findAll(): Pet[] {
    return readFromStorage<Pet>(STORAGE_KEYS.PETS)
  },
  findById(id: string): Pet | undefined {
    return this.findAll().find(p => p.id === id)
  },
  save(pet: Pet): Pet {
    const pets = this.findAll()
    const index = pets.findIndex(p => p.id === pet.id)
    if (index >= 0) {
      pets[index] = pet
    } else {
      pets.push(pet)
    }
    writeToStorage(STORAGE_KEYS.PETS, pets)
    return pet
  },
  delete(id: string): boolean {
    const pets = this.findAll().filter(p => p.id !== id)
    writeToStorage(STORAGE_KEYS.PETS, pets)
    return true
  },
  search(keyword: string): Pet[] {
    const kw = keyword.toLowerCase()
    return this.findAll().filter(p =>
      p.name.toLowerCase().includes(kw) ||
      p.ownerName.toLowerCase().includes(kw) ||
      p.ownerPhone.includes(kw)
    )
  }
}

export const surgeryTypeRepository = {
  findAll(): SurgeryType[] {
    return readFromStorage<SurgeryType>(STORAGE_KEYS.SURGERY_TYPES)
  },
  findById(id: string): SurgeryType | undefined {
    return this.findAll().find(s => s.id === id)
  },
  save(type: SurgeryType): SurgeryType {
    const types = this.findAll()
    const index = types.findIndex(s => s.id === type.id)
    if (index >= 0) {
      types[index] = type
    } else {
      types.push(type)
    }
    writeToStorage(STORAGE_KEYS.SURGERY_TYPES, types)
    return type
  },
  delete(id: string): boolean {
    const types = this.findAll().filter(s => s.id !== id)
    writeToStorage(STORAGE_KEYS.SURGERY_TYPES, types)
    return true
  }
}

export const operatingTableRepository = {
  findAll(): OperatingTable[] {
    return readFromStorage<OperatingTable>(STORAGE_KEYS.OPERATING_TABLES)
  },
  findActive(): OperatingTable[] {
    return this.findAll().filter(t => t.status === 'active')
  },
  findById(id: string): OperatingTable | undefined {
    return this.findAll().find(t => t.id === id)
  },
  findByCode(code: string): OperatingTable | undefined {
    return this.findAll().find(t => t.code === code)
  },
  save(table: OperatingTable): OperatingTable {
    const tables = this.findAll()
    const index = tables.findIndex(t => t.id === table.id)
    if (index >= 0) {
      tables[index] = table
    } else {
      tables.push(table)
    }
    writeToStorage(STORAGE_KEYS.OPERATING_TABLES, tables)
    return table
  },
  delete(id: string): boolean {
    const tables = this.findAll().filter(t => t.id !== id)
    writeToStorage(STORAGE_KEYS.OPERATING_TABLES, tables)
    return true
  }
}

export const scheduleRepository = {
  findAll(): SurgerySchedule[] {
    return readFromStorage<SurgerySchedule>(STORAGE_KEYS.SCHEDULES)
  },
  findById(id: string): SurgerySchedule | undefined {
    return this.findAll().find(s => s.id === id)
  },
  findByDate(date: string): SurgerySchedule[] {
    return this.findAll().filter(s => s.scheduledDate === date)
  },
  findByTableAndDate(tableId: string, date: string): SurgerySchedule[] {
    return this.findAll().filter(
      s => s.operatingTableId === tableId &&
        s.scheduledDate === date &&
        s.status !== 'cancelled' &&
        s.status !== 'timeout_released'
    )
  },
  findByStatus(status: SurgerySchedule['status']): SurgerySchedule[] {
    return this.findAll().filter(s => s.status === status)
  },
  findPendingApproval(node: string): SurgerySchedule[] {
    const statusMap: Record<string, SurgerySchedule['status']> = {
      surgeon: 'pending_approval',
      anesthesiologist: 'approved_by_surgeon',
      director: 'approved_by_anesthesiologist'
    }
    return this.findAll().filter(s => s.status === statusMap[node])
  },
  save(schedule: SurgerySchedule): SurgerySchedule {
    const schedules = this.findAll()
    const index = schedules.findIndex(s => s.id === schedule.id)
    schedule.updatedAt = new Date().toISOString()
    if (index >= 0) {
      schedules[index] = schedule
    } else {
      schedules.push(schedule)
    }
    writeToStorage(STORAGE_KEYS.SCHEDULES, schedules)
    return schedule
  },
  delete(id: string): boolean {
    const schedules = this.findAll().filter(s => s.id !== id)
    writeToStorage(STORAGE_KEYS.SCHEDULES, schedules)
    return true
  }
}

export const waitlistRepository = {
  findAll(): WaitlistItem[] {
    return readFromStorage<WaitlistItem>(STORAGE_KEYS.WAITLIST)
  },
  findById(id: string): WaitlistItem | undefined {
    return this.findAll().find(w => w.id === id)
  },
  findWaiting(): WaitlistItem[] {
    return this.findAll()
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
  save(item: WaitlistItem): WaitlistItem {
    const items = this.findAll()
    const index = items.findIndex(w => w.id === item.id)
    const now = new Date().toISOString()
    item.updatedAt = now
    if (index >= 0) {
      items[index] = item
    } else {
      if (!item.enqueuedAt) item.enqueuedAt = item.createdAt || now
      items.push(item)
    }
    writeToStorage(STORAGE_KEYS.WAITLIST, items)
    return item
  },
  delete(id: string): boolean {
    const items = this.findAll().filter(w => w.id !== id)
    writeToStorage(STORAGE_KEYS.WAITLIST, items)
    return true
  },
  updatePositions(): void {
    const waiting = this.findWaiting()
    waiting.forEach((item, index) => {
      item.queuePosition = index + 1
    })
    writeToStorage(STORAGE_KEYS.WAITLIST, this.findAll())
  }
}

export const userRepository = {
  findAll(): User[] {
    return readFromStorage<User>(STORAGE_KEYS.USERS)
  },
  findById(id: string): User | undefined {
    return this.findAll().find(u => u.id === id)
  },
  findByRole(role: User['role']): User[] {
    return this.findAll().filter(u => u.role === role && u.active)
  },
  save(user: User): User {
    const users = this.findAll()
    const index = users.findIndex(u => u.id === user.id)
    if (index >= 0) {
      users[index] = user
    } else {
      users.push(user)
    }
    writeToStorage(STORAGE_KEYS.USERS, users)
    return user
  },
  delete(id: string): boolean {
    const users = this.findAll().filter(u => u.id !== id)
    writeToStorage(STORAGE_KEYS.USERS, users)
    return true
  }
}

export const notificationRepository = {
  findAll(): Notification[] {
    return readFromStorage<Notification>(STORAGE_KEYS.NOTIFICATIONS)
  },
  findUnread(role?: string): Notification[] {
    return this.findAll().filter(n =>
      !n.read && (!role || !n.recipientRole || n.recipientRole === role)
    )
  },
  save(notification: Notification): Notification {
    const notifications = this.findAll()
    notifications.unshift(notification)
    writeToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications)
    return notification
  },
  markAsRead(id: string): void {
    const notifications = this.findAll()
    const n = notifications.find(x => x.id === id)
    if (n) {
      n.read = true
      writeToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications)
    }
  },
  markAllAsRead(): void {
    const notifications = this.findAll()
    notifications.forEach(n => (n.read = true))
    writeToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications)
  },
  delete(id: string): boolean {
    const notifications = this.findAll().filter(n => n.id !== id)
    writeToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications)
    return true
  }
}

export const surgeryRecordRepository = {
  findAll(): SurgeryRecord[] {
    return readFromStorage<SurgeryRecord>(STORAGE_KEYS.SURGERY_RECORDS)
  },
  findById(id: string): SurgeryRecord | undefined {
    return this.findAll().find(r => r.id === id)
  },
  findByScheduleId(scheduleId: string): SurgeryRecord | undefined {
    return this.findAll().find(r => r.scheduleId === scheduleId)
  },
  save(record: SurgeryRecord): SurgeryRecord {
    const records = this.findAll()
    const index = records.findIndex(r => r.id === record.id)
    if (index >= 0) {
      records[index] = record
    } else {
      records.push(record)
    }
    writeToStorage(STORAGE_KEYS.SURGERY_RECORDS, records)
    return record
  },
  delete(id: string): boolean {
    const records = this.findAll().filter(r => r.id !== id)
    writeToStorage(STORAGE_KEYS.SURGERY_RECORDS, records)
    return true
  }
}

export function initializeMockData(): void {
  if (localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
    return
  }

  const users: User[] = [
    { id: 'u1', username: 'drzhang', name: '张医生', role: 'surgeon', phone: '13800138001', active: true },
    { id: 'u2', username: 'drli', name: '李医生', role: 'surgeon', phone: '13800138002', active: true },
    { id: 'u3', username: 'drwang', name: '王医师', role: 'anesthesiologist', phone: '13800138003', active: true },
    { id: 'u4', username: 'drchen', name: '陈主任', role: 'director', phone: '13800138004', active: true },
    { id: 'u5', username: 'reception', name: '前台小美', role: 'receptionist', phone: '13800138005', active: true },
    { id: 'u6', username: 'admin', name: '系统管理员', role: 'admin', phone: '13800138000', active: true }
  ]
  writeToStorage(STORAGE_KEYS.USERS, users)

  const operatingTables: OperatingTable[] = [
    {
      id: 't1', name: '一号手术台', code: 'OT-001', location: '二楼手术区A',
      equipment: ['高频电刀', '心电监护仪', '麻醉呼吸机', '无影灯'],
      status: 'active', createdAt: new Date().toISOString()
    },
    {
      id: 't2', name: '二号手术台', code: 'OT-002', location: '二楼手术区A',
      equipment: ['高频电刀', '心电监护仪', '麻醉呼吸机'],
      status: 'active', createdAt: new Date().toISOString()
    },
    {
      id: 't3', name: '三号手术台', code: 'OT-003', location: '二楼手术区B',
      equipment: ['微创设备', '心电监护仪', '麻醉呼吸机', '无影灯'],
      status: 'active', createdAt: new Date().toISOString()
    },
    {
      id: 't4', name: '急诊手术台', code: 'OT-004', location: '一楼急诊区',
      equipment: ['急救设备', '心电监护仪', '麻醉呼吸机', '无影灯'],
      status: 'active', createdAt: new Date().toISOString()
    }
  ]
  writeToStorage(STORAGE_KEYS.OPERATING_TABLES, operatingTables)

  const surgeryTypes: SurgeryType[] = [
    { id: 'st1', name: '公犬绝育术', category: '常规手术', estimatedDuration: 60, description: '睾丸切除术' },
    { id: 'st2', name: '母犬绝育术', category: '常规手术', estimatedDuration: 90, description: '卵巢子宫切除术' },
    { id: 'st3', name: '公猫绝育术', category: '常规手术', estimatedDuration: 45, description: '睾丸切除术' },
    { id: 'st4', name: '母猫绝育术', category: '常规手术', estimatedDuration: 75, description: '卵巢子宫切除术' },
    { id: 'st5', name: '膀胱切开取石术', category: '泌尿系统', estimatedDuration: 120, description: '治疗尿结石' },
    { id: 'st6', name: '股骨骨折内固定术', category: '骨科手术', estimatedDuration: 180, description: '骨折修复手术' },
    { id: 'st7', name: '髌骨脱位修复术', category: '骨科手术', estimatedDuration: 150, description: '滑车沟加深术' },
    { id: 'st8', name: '眼睑内翻矫正术', category: '眼科手术', estimatedDuration: 90, description: '眼睑整形手术' },
    { id: 'st9', name: '耳道切除术', category: '耳鼻喉科', estimatedDuration: 120, description: '慢性耳病治疗' },
    { id: 'st10', name: '肿瘤切除术', category: '肿瘤手术', estimatedDuration: 150, description: '体表及内脏肿瘤切除' },
    { id: 'st11', name: '胃肠异物取出术', category: '消化系统', estimatedDuration: 120, description: '开腹取异物' },
    { id: 'st12', name: '剖腹产术', category: '产科手术', estimatedDuration: 90, description: '紧急或择期剖腹产' }
  ]
  writeToStorage(STORAGE_KEYS.SURGERY_TYPES, surgeryTypes)

  const pets: Pet[] = [
    {
      id: 'p1', name: '豆豆', species: 'dog', breed: '金毛犬',
      age: 3, ageUnit: 'year', gender: 'male', weight: 28.5,
      ownerName: '王先生', ownerPhone: '13900001111', medicalHistory: '疫苗齐全，无过敏史'
    },
    {
      id: 'p2', name: '咪咪', species: 'cat', breed: '英短',
      age: 2, ageUnit: 'year', gender: 'female', weight: 4.2,
      ownerName: '李女士', ownerPhone: '13900002222', medicalHistory: '去年接种过疫苗'
    },
    {
      id: 'p3', name: '旺财', species: 'dog', breed: '泰迪',
      age: 5, ageUnit: 'year', gender: 'neutered_male', weight: 6.8,
      ownerName: '张大爷', ownerPhone: '13900003333', medicalHistory: '有髌骨脱位病史'
    },
    {
      id: 'p4', name: '雪球', species: 'rabbit', breed: '垂耳兔',
      age: 1, ageUnit: 'year', gender: 'female', weight: 2.1,
      ownerName: '刘小姐', ownerPhone: '13900004444', medicalHistory: '体健'
    },
    {
      id: 'p5', name: '大黄', species: 'dog', breed: '中华田园犬',
      age: 4, ageUnit: 'year', gender: 'male', weight: 22.0,
      ownerName: '赵阿姨', ownerPhone: '13900005555', medicalHistory: '疑似膀胱结石'
    },
    {
      id: 'p6', name: '小白', species: 'cat', breed: '布偶猫',
      age: 1, ageUnit: 'year', gender: 'male', weight: 5.5,
      ownerName: '孙先生', ownerPhone: '13900006666', medicalHistory: '需做绝育手术'
    }
  ]
  writeToStorage(STORAGE_KEYS.PETS, pets)

  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true')
}
