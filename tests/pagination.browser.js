import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import BaseComponents from '../src/components/base'
// Open /tests/pagination.html with the Vite dev server. Real browser geometry
// is essential: a DOM mock cannot verify A4 overflow or font measurement.
import { createApp, h, ref, nextTick } from 'vue'
import ResumeRender from '../src/components/share/ResumeRender.vue'
import { TEMPLATE_PRESETS } from '../src/templates/config'

createApp({
  setup() {
    const renderer = ref(null)
    const config = ref(TEMPLATE_PRESETS[0].configJson)
    const data = ref({})
    const scale = ref(1)
    const results = ref([])
    const running = ref(false)
    async function run() {
      running.value = true
      results.value = []
      const layouts = new Map()
      const longText = Array.from({ length: 110 }, (_, i) => `段落${String(i).padStart(3, '0')}：中文和 Unicode 🚀 文本保留，Spring Boot 服务支持数据处理与检索问答。`)
      const cases = TEMPLATE_PRESETS.map(preset => ({ name: preset.name, config: preset.configJson, sharedTypography: true, data: {
        basic: { name: '分页验证', phone: '13800000000' },
        work: Array.from({ length: 12 }, (_, i) => ({ company: `公司${i}`, position: '开发工程师', description: `<ul><li>完成业务接口与权限校验。</li><li>完善数据处理、检索与任务流程。</li></ul>` })),
        edu: [{ school: '示例大学', major: '计算机科学', degree: '本科', startDate: '2021-09', endDate: '2025-06' }],
        project: [{ name: '没有日期的项目', role: '开发者', description: '<ul><li>项目内容一</li><li>项目内容二</li></ul>' }],
        honors: '<ul><li>荣誉一</li><li>荣誉二</li></ul>',
        skill: [{ category: '技术', skills: [{ name: 'Java' }, { name: 'Python' }] }],
        custom: [{ title: '补充', content: '<ol start="3"><li>补充内容一</li><li>补充内容二</li></ol>' }],
      } }))
      cases.push({ name: '富文本末尾空列表项', config: TEMPLATE_PRESETS[0].configJson, cleanEmptyLists: true, data: {
        basic: { name: '内容规范化验证' }, honors: '<ul><li>真实荣誉</li><li><p><br></p></li></ul><p><br></p>',
        work: [{ company: '示例公司', description: '<p><br></p><p>有效正文</p><p><br></p>' }],
      } })
      for (const preset of TEMPLATE_PRESETS.filter(p => p.configJson.options.renderVersion === 2)) {
        cases.push({ name: `${preset.name} / 跨页标题与条目信息仅显示一次`, config: preset.configJson, continuationMetadata: true, data: {
          basic: { name: '版式验证', presentation: { fontSize: '14pt', lineHeight: 1.5 } },
          project: [{ name: 'LONG-HEADING 多部门协作的智能知识管理与企业业务编排服务平台项目', role: 'CONTINUATION-ROLE', url: 'https://example.com/CONTINUATION-URL', startDate: '2021-09', endDate: '2026-12', description: Array.from({ length: 70 }, (_, i) => `<p>ROW-${i} 完整段落用于检查跨页后项目名称、角色和链接不重复，日期列不得压住标题或正文。</p>`).join('') }],
        } })
      }
      for (const preset of [TEMPLATE_PRESETS[0], TEMPLATE_PRESETS.find(p => p.configJson.layoutType === 'sidebar')]) {
        cases.push({ name: `${preset.name} / 页尾接排项目`, config: preset.configJson,
          firstPageMustInclude: 'FOLLOW-000',
          data: {
            basic: { name: '页尾空间验证' },
            project: [
              { name: '前一项目', role: '开发者', description: Array.from({ length: 20 }, (_, i) => `<p>LEAD-${String(i).padStart(3, '0')}：完成业务接口与权限校验。</p>`).join('') },
              { name: '后一项目', role: '开发者', description: `<ol start="3">${Array.from({ length: 20 }, (_, i) => `<li>FOLLOW-${String(i).padStart(3, '0')}：完善数据处理与检索问答 🚀。</li>`).join('')}</ol>` },
            ],
          },
        })
        cases.push({ name: `${preset.name} / 超长经历`, config: preset.configJson, tokens: longText, data: {
          basic: { name: '超长测试' }, project: [{ name: '超长项目', role: '开发者', description: `<ol>${longText.map(t => `<li><strong>${t}</strong></li>`).join('')}</ol>` }],
        } })
        const paragraphCase = { name: `${preset.name} / 超长单段利用首页`, config: preset.configJson,
          firstPageMustInclude: 'LONG-000',
          data: { basic: { name: '长段落验证' }, project: [{ name: '长段落项目', role: '开发者', description: `<p>${Array.from({ length: 180 }, (_, i) => `LONG-${String(i).padStart(3, '0')}：完成数据处理与检索问答🚀。`).join(' ')}</p>` }] },
        }
        cases.push(paragraphCase, { ...paragraphCase, name: `${paragraphCase.name} / 缩放预览`, scale: .4, compare: paragraphCase.name })
        cases.push({ name: `${preset.name} / 超长标题`, config: preset.configJson, data: { work: [{ company: '超长标题中文🚀'.repeat(500), description: '<p>标题之后的正文</p>' }] } })
      }
      cases.push({ name: '空简历', config: TEMPLATE_PRESETS[0].configJson, data: {} })
      for (const test of cases) {
        try {
          config.value = test.config
          data.value = test.data
          scale.value = test.scale || 1
          await nextTick()
          await renderer.value.whenReady()
          const host = renderer.value.$el
          const pages = [...host.querySelectorAll('.paginated-page')]
          if (!pages.length) throw new Error('没有生成页面')
          for (const page of pages) {
            if (Math.abs(page.offsetHeight - 1122.52) > 1) throw new Error('A4 高度错误')
            for (const flow of page.querySelectorAll('.resume-page-flow')) {
              if (flow.scrollHeight > flow.clientHeight + 1 || flow.scrollWidth > flow.clientWidth + 1) throw new Error('页面溢出')
            }
            const sidebar = page.querySelector('.resume-sidebar')
            if (sidebar && sidebar.offsetHeight !== page.offsetHeight) throw new Error('侧栏未铺满')
          }
          const clean = text => text.replace(/\s/g, '')
          const layout = pages.map(page => clean(page.textContent)).join('\n')
          if (test.compare && layouts.get(test.compare) !== layout) throw new Error('缩放预览与未缩放打印的分页不同')
          layouts.set(test.name, layout)
          const source = host.querySelector('.resume-measure')
          const output = host.querySelector('.resume-pages')
          if ([...output.querySelectorAll('.section-title')].some(title => title.textContent.includes('（续）'))) throw new Error('跨页标题包含多余的续字标记')
          if (output.querySelectorAll('.section-title').length !== source.querySelectorAll('.section-title').length)
            throw new Error('模块标题重复或丢失')
          // All content bodies, including split list items, must survive exactly.
          for (const selector of ['.entry-desc', '.entry-highlights', '.resume-skills']) {
            const before = clean([...source.querySelectorAll(selector)].map(e => e.textContent).join(''))
            const after = clean([...output.querySelectorAll(selector)].map(e => e.textContent).join(''))
            if (before !== after) throw new Error(`内容不一致 ${selector}`)
          }
          if (test.firstPageMustInclude) {
            if (!pages[0].textContent.includes(test.firstPageMustInclude)) throw new Error('后一项目整段被移到下一页，页尾未接排')
            for (const entry of output.querySelectorAll('.resume-entry')) {
              const body = entry.querySelector('.entry-desc,.entry-highlights')
              if (!body?.textContent.trim()) throw new Error('分页只留下项目标题，未带正文')
            }
            if ([...output.querySelectorAll('.entry-desc li')].some(item => !item.textContent.trim())) throw new Error('分页产生空列表项')
            const values = [...output.querySelectorAll('.entry-desc ol > li')].map(item => item.getAttribute('value'))
            const start = Number(source.querySelector('.entry-desc ol')?.getAttribute('start')) || 1
            if (values.some((value, i) => Number(value) !== i + start)) throw new Error('续页有序列表编号不连续')
          }
          if (test.tokens && pages.length < 2) throw new Error('超长内容没有分页')
          if (!test.tokens && test.name.includes('超长标题') && !output.textContent.includes('标题之后的正文')) throw new Error('长标题之后正文丢失')
          if (test.sharedTypography) {
            const type = getComputedStyle(pages[0]), rhythm = `${type.fontSize}/${type.lineHeight}`
            if (layouts.has('shared-body-rhythm') && layouts.get('shared-body-rhythm') !== rhythm) throw new Error('模板改变了正文字号或行距')
            layouts.set('shared-body-rhythm', rhythm)
            const project = output.querySelector('.entry-project'), education = output.querySelector('.entry-edu')
            const body = project.closest('.section-body').getBoundingClientRect()
            if (Math.abs(project.querySelector('.entry-name').getBoundingClientRect().left - body.left) > 1) throw new Error('无日期项目仍被缩进日期列')
            const school = education.querySelector('.entry-name').getBoundingClientRect(), date = education.querySelector('.entry-date').getBoundingClientRect()
            if (date.left <= school.right || Math.abs(date.right - education.getBoundingClientRect().right) > 1) throw new Error('教育日期未靠右对齐')
            const projectItem = getComputedStyle(source.querySelector('.entry-project li + li')), honorItem = getComputedStyle(source.querySelector('[data-module="8"] li + li'))
            if (projectItem.lineHeight !== honorItem.lineHeight || projectItem.marginTop !== honorItem.marginTop) throw new Error('项目正文与荣誉奖项行距/段距不一致')
          }
          if (test.cleanEmptyLists && [...output.querySelectorAll('li')].some(item => !item.textContent.trim())) throw new Error('输出仍存在空列表项')
          if (test.continuationMetadata) {
            if (pages.length < 2) throw new Error('未覆盖跨页内容')
            for (const selector of ['.entry-name', '.entry-date', '.entry-sub', '.entry-url']) {
              if (output.querySelectorAll(selector).length !== 1 || pages.slice(1).some(page => page.querySelector(selector)))
                throw new Error('条目信息重复或丢失 ' + selector)
            }
            for (const entry of output.querySelectorAll('.resume-entry')) {
              const a = entry.querySelector('.entry-name')?.getBoundingClientRect(), b = entry.querySelector('.entry-date')?.getBoundingClientRect()
              if (a && b && Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1) throw new Error('标题与日期区域重叠')
            }
          }
          results.value.push(`PASS ${test.name} — ${pages.length} 页`)
        } catch (error) {
          results.value.push(`FAIL ${test.name} — ${error.message}`)
        }
      }
      try {
        const documentFor = items => ({ content: [
          { id: '1', moduleType: 1, moduleData: { name: '版本对比' } },
          { id: '42', moduleType: 4, moduleData: { items } },
        ] })
        const first = { name: '保留项目', description: '<ol><li><b>负责</b>接口开发</li><li>不改动</li></ol>' }
        const edited = { ...first, description: first.description.replace('开发', '设计') }
        const last = { name: '末尾项目' }
        const official = documentFor([first, { name: '已删除' }, last])
        const candidate = documentFor([edited, last, { name: '已新增' }])
        const original = JSON.stringify([official, candidate])
        data.value = { ...candidate, compareWith: official }
        await nextTick()
        await renderer.value.whenReady()
        const pages = renderer.value.$el.querySelector('.resume-pages')
        const find = selector => pages.querySelector(selector)?.textContent
        if (find('ol li del') !== '开发' || find('ol li ins') !== '设计' || find('ol li b') !== '负责')
          throw new Error('字级标记或富文本结构错误')
        if (!find('.resume-entry.diff-remove')?.includes('已删除') || !find('.resume-entry.diff-add')?.includes('已新增'))
          throw new Error('增删条目定位错误')
        if (new Set([...pages.querySelectorAll('[data-change]')].map(n => n.dataset.change)).size !== 3)
          throw new Error('导航计数错误')
        data.value = candidate
        await nextTick()
        await renderer.value.whenReady()
        if (pages.querySelector('[data-change]') || JSON.stringify([official, candidate]) !== original)
          throw new Error('预览混入对比标记或源数据被修改')
        results.value.push('PASS 简历版本对比与纯净预览')
      } catch (error) {
        results.value.push('FAIL 简历版本对比 — ' + error.message)
      }
      running.value = false
    }
    return () => h('main', [
      h('button', { onClick: run, disabled: running.value }, running.value ? '运行中' : '运行分页检查'),
      h('pre', { role: 'status' }, results.value.join('\n')),
      h(ResumeRender, { ref: renderer, ...data.value, templateConfig: config.value, style: { transform: `scale(${scale.value})`, transformOrigin: 'top left' } }),
    ])
  },
}).use(BaseComponents).use(ElementPlus).mount('#app')
