// 仅供模板预览使用；从不写入用户的简历。
export const RESUME_DEMO = {
  basic: { name: '林予安', phone: '138 0000 0000', email: 'lin@example.com', location: '杭州', intent: { position: '前端开发工程师', status: '在职，考虑机会', city: '杭州' } },
  work: [
    { company: '星河科技有限公司', position: '高级前端开发工程师', startDate: '2022-06', endDate: '至今', description: '<ul><li>负责企业级产品的前端架构与组件体系建设，覆盖 12 个业务模块。</li><li>优化核心页面性能，首屏加载时间缩短 38%。</li></ul>' },
    { company: '远山数字科技', position: '前端开发工程师', startDate: '2020-07', endDate: '2022-05', description: '<ul><li>参与业务平台开发与复杂交互实现，沉淀通用组件。</li><li>完善自动化构建流程，持续改善关键操作体验。</li></ul>' },
  ],
  project: [
    { name: '企业协同工作台', role: '前端负责人 · Vue 3 / TypeScript / Vite', description: '', highlights: ['设计统一组件库与权限体系，支持多团队独立迭代。', '建立性能监控与质量检查流程，提升产品稳定性。'] },
  ],
  edu: [{ school: '浙江工业大学', major: '计算机科学与技术', degree: '本科', startDate: '2016-09', endDate: '2020-06' }],
  educationHonors: '',
  skill: [{ content: '<p><strong>技术与工程实践</strong></p><p>熟练使用 Vue 3、TypeScript、JavaScript、CSS / HTML，具备性能优化与组件设计经验。</p>' }],
  custom: [{ title: '自我评价', content: '<p>关注用户体验与代码质量，具备良好的跨团队协作能力，习惯以清晰的沟通推动问题解决。</p>' }],
}

export const RESUME_DEMO_EN = {
  basic: { name: 'Yuan Lin', phone: '+86 138 0000 0000', email: 'lin@example.com', location: 'Hangzhou', intent: { position: 'Frontend Engineer' } },
  work: [{ company: 'Stellar Technology', position: 'Senior Frontend Engineer', startDate: '2022-06', endDate: 'Present', description: '<ul><li>Led frontend architecture across 12 enterprise product modules.</li><li>Reduced initial load time by 38% through performance optimization.</li></ul>' }],
  project: [{ name: 'Enterprise Workspace', role: 'Frontend Lead · Vue 3 / TypeScript', description: '<ul><li>Designed reusable components and access controls for multiple teams.</li><li>Introduced performance monitoring and release workflows.</li></ul>' }],
  edu: [{ school: 'Zhejiang University of Technology', major: 'Computer Science', degree: 'Bachelor', startDate: '2016-09', endDate: '2020-06' }],
  skill: [{ content: '<p>Vue 3, TypeScript, JavaScript, CSS, HTML, performance optimization and accessible interface development.</p>' }],
  honors: '', custom: [],
}
