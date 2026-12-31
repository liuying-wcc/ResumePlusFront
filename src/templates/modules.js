import { MODULE_META, MODULE_TYPE } from '@/models/resume'
import ResumeEntries from '@/components/resume/ResumeEntries.vue'
import ResumeSkills from '@/components/resume/ResumeSkills.vue'
import ResumeCustom from '@/components/resume/ResumeCustom.vue'

// 新增内容类型时，在这里登记标题、有效内容规则和展示组件。
export const MODULE_REGISTRY = {
  [MODULE_TYPE.SUMMARY]: {
    ...MODULE_META[MODULE_TYPE.SUMMARY],
    component: ResumeSkills,
    visible: (data) => data.summary.length,
    props: (data) => ({ items: data.summary }),
  },
  [MODULE_TYPE.EDUCATION]: {
    ...MODULE_META[MODULE_TYPE.EDUCATION],
    component: ResumeEntries,
    visible: (data) => data.edu.length,
    props: (data, config) => ({ language: config.options.labelLanguage, kind: 'edu', items: data.edu }),
  },
  [MODULE_TYPE.WORK]: {
    ...MODULE_META[MODULE_TYPE.WORK],
    component: ResumeEntries,
    visible: (data) => data.work.length,
    props: (data, config) => ({ language: config.options.labelLanguage, kind: 'work', items: data.work }),
  },
  [MODULE_TYPE.INTERN]: {
    ...MODULE_META[MODULE_TYPE.INTERN],
    component: ResumeEntries,
    visible: (data) => data.intern.length,
    props: (data, config) => ({ language: config.options.labelLanguage, kind: 'intern', items: data.intern }),
  },
  [MODULE_TYPE.PROJECT]: {
    ...MODULE_META[MODULE_TYPE.PROJECT],
    component: ResumeEntries,
    visible: (data) => data.project.length,
    props: (data, config) => ({ language: config.options.labelLanguage, kind: 'project', items: data.project }),
  },
  [MODULE_TYPE.OPENSOURCE]: {
    ...MODULE_META[MODULE_TYPE.OPENSOURCE],
    component: ResumeEntries,
    visible: (data) => data.opensource.length,
    props: (data, config) => ({ language: config.options.labelLanguage, kind: 'opensource', items: data.opensource }),
  },
  [MODULE_TYPE.SKILL]: {
    ...MODULE_META[MODULE_TYPE.SKILL],
    component: ResumeSkills,
    visible: (data) => data.skill.length,
    props: (data) => ({ items: data.skill }),
  },
  [MODULE_TYPE.HONORS]: {
    ...MODULE_META[MODULE_TYPE.HONORS],
    component: ResumeSkills,
    visible: (data) => data.honors.length,
    props: (data) => ({ items: data.honors }),
  },
  [MODULE_TYPE.CUSTOM]: {
    ...MODULE_META[MODULE_TYPE.CUSTOM],
    component: ResumeCustom,
    visible: (data) => data.custom.length,
  },
}
