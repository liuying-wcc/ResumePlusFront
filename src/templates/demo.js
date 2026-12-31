// 仅供模板预览使用；从不写入用户的简历。
export const RESUME_DEMO = {
  basic: {
    name: '林予安',
    phone: '138 0000 0000',
    email: 'lin@example.com',
    city: '杭州',
    intent: { position: '前端开发工程师', status: '在职，考虑机会', city: '杭州' },
  },
  summary: [
    { content: '<p>关注用户体验与代码质量，具备良好的跨团队协作能力，习惯以清晰的沟通推动问题解决。</p>' },
  ],
  edu: [
    {
      school: '浙江工业大学',
      major: '计算机科学与技术',
      degree: '本科',
      studyType: '全日制',
      startDate: '2016.09',
      endDate: '2020.06',
    },
  ],
  work: [
    {
      company: '星河科技有限公司',
      role: '高级前端开发工程师',
      department: '基础产品部',
      startDate: '2022.06',
      endDate: '',
      isCurrent: true,
      techStack: ['Vue 3', 'TypeScript', 'Vite'],
      bullets: [
        { content: '<p>负责企业级产品的前端架构与组件体系建设，覆盖 12 个业务模块。</p>' },
        { content: '<p>优化核心页面性能，首屏加载时间缩短 38%。</p>' },
      ],
    },
    {
      company: '远山数字科技',
      role: '前端开发工程师',
      startDate: '2020.07',
      endDate: '2022.05',
      bullets: [
        { content: '<p>参与业务平台开发与复杂交互实现，沉淀通用组件。</p>' },
        { content: '<p>完善自动化构建流程，持续改善关键操作体验。</p>' },
      ],
    },
  ],
  intern: [],
  project: [
    {
      name: '企业协同工作台',
      role: '前端负责人',
      startDate: '2023.03',
      endDate: '',
      isCurrent: true,
      techStack: ['Vue 3', 'TypeScript', 'Vite'],
      description: '',
      highlights: [
        { content: '<p>设计统一组件库与权限体系，支持多团队独立迭代。</p>' },
        { content: '<p>建立性能监控与质量检查流程，提升产品稳定性。</p>' },
      ],
    },
  ],
  opensource: [],
  skill: [
    {
      content:
        '<p><strong>技术与工程实践：</strong>熟练使用 Vue 3、TypeScript、JavaScript、CSS / HTML，具备性能优化与组件设计经验。</p>',
    },
  ],
  honors: [],
  custom: [],
}

export const RESUME_DEMO_EN = {
  basic: {
    name: 'Yuan Lin',
    phone: '+86 138 0000 0000',
    email: 'lin@example.com',
    city: 'Hangzhou',
    intent: { position: 'Frontend Engineer' },
  },
  summary: [],
  edu: [
    {
      school: 'Zhejiang University of Technology',
      major: 'Computer Science',
      degree: 'Bachelor',
      startDate: '2016.09',
      endDate: '2020.06',
    },
  ],
  work: [
    {
      company: 'Stellar Technology',
      role: 'Senior Frontend Engineer',
      startDate: '2022.06',
      endDate: '',
      isCurrent: true,
      techStack: ['Vue 3', 'TypeScript'],
      bullets: [
        { content: '<p>Led frontend architecture across 12 enterprise product modules.</p>' },
        { content: '<p>Reduced initial load time by 38% through performance optimization.</p>' },
      ],
    },
  ],
  intern: [],
  project: [
    {
      name: 'Enterprise Workspace',
      role: 'Frontend Lead',
      techStack: ['Vue 3', 'TypeScript'],
      highlights: [
        { content: '<p>Designed reusable components and access controls for multiple teams.</p>' },
        { content: '<p>Introduced performance monitoring and release workflows.</p>' },
      ],
    },
  ],
  opensource: [],
  skill: [
    {
      content:
        '<p>Vue 3, TypeScript, JavaScript, CSS, HTML, performance optimization and accessible interface development.</p>',
    },
  ],
  honors: [],
  custom: [],
}
