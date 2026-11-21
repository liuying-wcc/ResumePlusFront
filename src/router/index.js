import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: () => homeForUserType(),
  },
  {
    path: '/auth/login',
    name: 'login',
    component: () => import('../views/auth/LoginView.vue'),
  },
  {
    path: '/auth/register',
    name: 'register',
    component: () => import('../views/auth/RegisterView.vue'),
  },
  {
    path: '/applicant/resumes',
    name: 'resumeList',
    component: () => import('../views/applicant/ResumeListView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/applicant/jobs',
    name: 'jobMarket',
    component: () => import('../views/applicant/JobMarketView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/applicant/applications',
    name: 'applicationTrack',
    component: () => import('../views/applicant/ApplicationTrackView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/applicant/resumes/:id',
    name: 'resumeEditor',
    component: () => import('../views/applicant/ResumeEditor.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/share/:code',
    name: 'shareView',
    component: () => import('../views/share/ShareView.vue'),
    meta: { public: true },
  },
  {
    path: '/print/resume',
    name: 'resumePrint',
    component: () => import('../views/print/ResumePrintView.vue'),
    meta: { public: true },
  },
  {
    path: '/msg/center',
    name: 'messageCenter',
    component: () => import('../views/common/MessageCenterView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/pay',
    name: 'pay',
    component: () => import('../views/pay/PayView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('../views/common/ProfileView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recruiter/company',
    name: 'recruiterCompany',
    component: () => import('../views/recruiter/CompanyView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recruiter/applications',
    name: 'recruiterInbox',
    component: () => import('../views/recruiter/RecruiterInboxView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recruiter/jobs',
    name: 'recruiterJobs',
    component: () => import('../views/recruiter/JobListView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recruiter/jobs/new',
    name: 'jobCreate',
    component: () => import('../views/recruiter/JobFormView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recruiter/jobs/:id/edit',
    name: 'jobEdit',
    component: () => import('../views/recruiter/JobFormView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/dashboard',
    name: 'adminDashboard',
    component: () => import('../views/admin/DashboardView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/users',
    name: 'adminUsers',
    component: () => import('../views/admin/UserManageView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/companies',
    name: 'adminCompanies',
    component: () => import('../views/admin/CompanyReviewView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/jobs',
    name: 'adminJobs',
    component: () => import('../views/admin/JobAdminView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/templates',
    name: 'adminTemplates',
    component: () => import('../views/admin/TemplateManageView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/dicts',
    name: 'adminDicts',
    component: () => import('../views/admin/DictManageView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/admins',
    name: 'adminAdmins',
    component: () => import('../views/admin/AdminManageView.vue'),
    meta: { requiresAuth: true, adminOnly: true },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 路由守卫：登录校验 + 角色越权拦截
router.beforeEach((to) => {
  const token = localStorage.getItem('token')

  if (to.meta.public) {
    return true
  }
  if (to.meta.requiresAuth && !token) {
    return { path: '/auth/login', query: { redirect: to.fullPath } }
  }
  // 已登录访问登录/注册页 → 跳回自己角色的落地页
  if ((to.path === '/auth/login' || to.path === '/auth/register') && token) {
    return homeForUserType()
  }
  // 角色越权：按路径前缀推断所需角色，不匹配则跳回自己的落地页
  const userType = Number(JSON.parse(localStorage.getItem('userInfo') || '{}')?.userType)
  const roleByPath = [
    { prefix: '/admin', role: 3 },
    { prefix: '/recruiter', role: 2 },
    { prefix: '/applicant', role: 1 },
  ]
  const required = roleByPath.find((r) => to.path.startsWith(r.prefix))?.role
  if (required && userType !== required) {
    return homeForUserType()
  }
  // 管理员管理页仅超级管理员可进
  if (to.meta.adminOnly) {
    const adminType = Number(JSON.parse(localStorage.getItem('userInfo') || '{}')?.adminType)
    if (adminType !== 0) return { path: '/admin/dashboard' }
  }
})

/** 按用户角色返回落地页；未登录 → 直接去登录页 */
function homeForUserType() {
  const userType = Number(JSON.parse(localStorage.getItem('userInfo') || '{}')?.userType)
  if (userType === 3) return '/admin/dashboard'
  if (userType === 2) return '/recruiter/jobs'
  if (userType === 1) return '/applicant/resumes'
  return '/auth/login'
}

export default router
