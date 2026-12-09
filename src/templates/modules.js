import { hasRichText } from '@/utils/sanitize'
import ResumeEntries from '@/components/resume/ResumeEntries.vue'
import ResumeSkills from '@/components/resume/ResumeSkills.vue'
import ResumeCustom from '@/components/resume/ResumeCustom.vue'
// 新增内容类型时，在这里登记标题、有效内容规则和展示组件。
export const MODULE_REGISTRY = {
  2: { title: '工作经历', english: 'EXPERIENCE', component: ResumeEntries, visible: data => data.work.length, props: (data, config) => ({ language: config.options.labelLanguage, kind: 'work', items: data.work }) },
  3: { title: '教育经历', english: 'EDUCATION', component: ResumeEntries, visible: data => data.edu.length, props: (data, config) => ({ language: config.options.labelLanguage, kind: 'edu', items: data.edu }) },
  4: { title: '项目经历', english: 'PROJECTS', component: ResumeEntries, visible: data => data.project.length, props: (data, config) => ({ language: config.options.labelLanguage, kind: 'project', items: data.project }) },
  5: { title: '专业技能', english: 'SKILLS', component: ResumeSkills, visible: data => data.skill.length, props: data => ({ items: data.skill }) },
  6: { title: '自定义内容', english: '', component: ResumeCustom, visible: data => data.custom.length },
  8: { title: '荣誉奖项', english: 'HONORS & AWARDS', component: ResumeCustom, visible: data => hasRichText(data.honors), props: data => ({ item: { content: data.honors } }) },
}
