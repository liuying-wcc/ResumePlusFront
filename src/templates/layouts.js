import SingleColumnLayout from '@/components/resume/layouts/SingleColumnLayout.vue'
import SidebarLayout from '@/components/resume/layouts/SidebarLayout.vue'
// editorial / timeline 复用内容骨架，由根布局类控制网格、日期列等排版。
export const LAYOUT_REGISTRY = { single: SingleColumnLayout, sidebar: SidebarLayout, editorial: SingleColumnLayout, timeline: SingleColumnLayout }
