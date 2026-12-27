import { createRouter, createWebHistory } from 'vue-router'

const home = '/applicant/resumes'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: home },
    { path: '/auth/login', name: 'login', component: () => import('../views/auth/LoginView.vue') },
    { path: home, name: 'resumeList', component: () => import('../views/applicant/ResumeListView.vue') },
    { path: home + '/:id', name: 'resumeEditor', component: () => import('../views/applicant/ResumeEditor.vue') },
    // TODO(P2) 将历史职位书签转到私有岗位清单。P3 增加履历库。
    { path: '/profile', redirect: '/settings/profile' },
    { path: '/settings', component: () => import('../views/settings/SettingsView.vue'), redirect: '/settings/profile',
      children: [
        { path: 'profile', component: () => import('../views/common/ProfileView.vue') },
        { path: 'templates', component: () => import('../views/settings/TemplateManageView.vue') },
        { path: 'dicts', component: () => import('../views/settings/DictManageView.vue') },
        { path: 'cli', component: () => import('../views/settings/CliView.vue') },
      ],
    },
    // TODO(P6) 分享保持关闭。启用 ShareView 前补齐历史链接撤销和字段授权。
    { path: '/print/resume', name: 'resumePrint', component: () => import('../views/print/ResumePrintView.vue'), meta: { public: true } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue'), meta: { public: true } },
  ],
})

router.beforeEach((to) => {
  if (to.meta.public) return true
  const loggedIn = !!localStorage.getItem('token')
  if (to.name === 'login') return loggedIn ? home : true
  if (!loggedIn) return '/auth/login'
})

export default router
