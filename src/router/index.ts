import { createRouter, createWebHashHistory } from 'vue-router'
import Layout from '@/layouts/MainLayout.vue'

const routes = [
  {
    path: '/',
    component: Layout,
    redirect: '/schedule/board',
    children: [
      {
        path: 'schedule/board',
        name: 'ScheduleBoard',
        component: () => import('@/views/schedule/ScheduleBoard.vue'),
        meta: { title: '手术排台看板', icon: 'Calendar' }
      },
      {
        path: 'schedule/manage',
        name: 'ScheduleManage',
        component: () => import('@/views/schedule/ScheduleManage.vue'),
        meta: { title: '排期管理', icon: 'List' }
      },
      {
        path: 'schedule/tables',
        name: 'TableManage',
        component: () => import('@/views/schedule/TableManage.vue'),
        meta: { title: '手术台管理', icon: 'OfficeBuilding' }
      },
      {
        path: 'waitlist',
        name: 'Waitlist',
        component: () => import('@/views/waitlist/WaitlistPanel.vue'),
        meta: { title: '候补补位', icon: 'UserFilled' }
      },
      {
        path: 'approval',
        name: 'Approval',
        component: () => import('@/views/approval/ApprovalCenter.vue'),
        meta: { title: '多级审批', icon: 'Stamp' }
      },
      {
        path: 'record/new',
        name: 'NewRecord',
        component: () => import('@/views/record/SurgeryRecordForm.vue'),
        meta: { title: '手术登记', icon: 'DocumentAdd' }
      },
      {
        path: 'record/list',
        name: 'RecordList',
        component: () => import('@/views/record/SurgeryRecordList.vue'),
        meta: { title: '手术档案', icon: 'Document' }
      },
      {
        path: 'record/anesthesia/:id',
        name: 'AnesthesiaAssessment',
        component: () => import('@/views/record/AnesthesiaAssessment.vue'),
        meta: { title: '麻醉评估', icon: 'Monitor' }
      },
      {
        path: 'pets',
        name: 'PetManage',
        component: () => import('@/views/master/PetManage.vue'),
        meta: { title: '宠物档案', icon: 'Bell' }
      },
      {
        path: 'surgery-types',
        name: 'SurgeryTypeManage',
        component: () => import('@/views/master/SurgeryTypeManage.vue'),
        meta: { title: '手术类型', icon: 'CollectionTag' }
      },
      {
        path: 'users',
        name: 'UserManage',
        component: () => import('@/views/master/UserManage.vue'),
        meta: { title: '人员管理', icon: 'Avatar' }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/schedule/board'
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.afterEach((to) => {
  const title = (to.meta?.title as string) || '宠物手术排台管理系统'
  document.title = `${title} - 宠物手术排台管理系统`
})

export default router
