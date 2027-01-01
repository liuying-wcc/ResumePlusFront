import { createRouter, createWebHistory } from 'vue-router'

const homePath = '/'
const resumeListPath = '/resumes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/auth/login', name: 'login', component: () => import('../views/auth/LoginView.vue') },
    {
      path: homePath,
      component: () => import('../components/workspace/WorkspaceLayout.vue'),
      children: [
        { path: '', name: 'home', component: () => import('../views/home/HomeView.vue') },
        { path: 'profile-items', name: 'profileItems', component: () => import('../views/profile/ProfileItemsView.vue') },
        { path: 'resumes', name: 'resumeList', component: () => import('../views/resumes/ResumeListView.vue') },
        { path: 'jobs/:id?', name: 'jobs', component: () => import('../views/jobs/JobsView.vue') },
        {
          path: 'settings',
          component: () => import('../views/settings/SettingsView.vue'),
          redirect: '/settings/profile',
          children: [
            { path: 'profile', component: () => import('../views/common/ProfileView.vue') },
            { path: 'templates', component: () => import('../views/settings/TemplateManageView.vue') },
            { path: 'models', component: () => import('../views/settings/AiModelSettingsView.vue') },
            { path: 'usage', component: () => import('../views/settings/AiUsageView.vue') },
          ],
        },
      ],
    },
    { path: resumeListPath + '/:id', name: 'resumeEditor', component: () => import('../views/editor/ResumeEditor.vue') },
    {
      path: '/print/resume',
      name: 'resumePrint',
      component: () => import('../views/print/ResumePrintView.vue'),
      meta: { public: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

router.beforeEach((to) => {
  if (to.meta.public) return true
  const loggedIn = !!localStorage.getItem('token')
  if (to.name === 'login') return loggedIn ? homePath : true
  if (!loggedIn) return '/auth/login'
})

export default router
