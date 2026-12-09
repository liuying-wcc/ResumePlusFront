import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import BaseComponents from '../src/components/base'
// Run in Chromium via /tests/rich-text.html. Use the real contenteditable,
// browser selection, paste handler and native undo/redo transaction.
import { createApp, h, nextTick, ref } from 'vue'
import RichTextEditor from '../src/components/editor/RichTextEditor.vue'

createApp({
  setup() {
    const value = ref('')
    const component = ref(null)
    const results = ref([])
    const running = ref(false)
    const editor = () => component.value.$el.querySelector('[contenteditable]')
    const assert = (condition, message) => { if (!condition) throw new Error(message) }

    async function reset(html = '') {
      editor()?.blur()
      value.value = ''
      await nextTick()
      value.value = html
      await nextTick()
      const element = editor()
      element.focus()
      const range = document.createRange()
      range.selectNodeContents(element.querySelector('li') || element)
      range.collapse(false)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    }
    function paste(html, text = '') {
      const clipboardData = new DataTransfer()
      if (html) clipboardData.setData('text/html', html)
      if (text) clipboardData.setData('text/plain', text)
      editor().dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    }
    function noBlankBlocks() {
      assert(![...editor().querySelectorAll('p,div,li')].some(node => !node.textContent.trim()), '出现额外空段落或空列表项')
    }
    function visibleLines() {
      const walker = document.createTreeWalker(editor(), NodeFilter.SHOW_TEXT)
      const tops = []
      while (walker.nextNode()) {
        if (!walker.currentNode.textContent.trim()) continue
        const range = document.createRange()
        range.selectNodeContents(walker.currentNode)
        for (const rect of range.getClientRects()) if (!tops.some(top => Math.abs(top - rect.top) < 1)) tops.push(rect.top)
      }
      return tops.sort((a, b) => a - b)
    }
    function assertTwoAdjacentLines() {
      const lines = visibleLines()
      const lineHeight = Number.parseFloat(getComputedStyle(editor()).lineHeight)
      assert(lines.length === 2 && Math.abs(lines[1] - lines[0] - lineHeight) < 2, '粘贴产生可见空行')
    }
    async function run() {
      running.value = true
      results.value = []
      const cases = [
        ['换行后粘贴网页单行，保留加粗', async () => {
          await reset('<p>已有内容</p>')
          document.execCommand('insertParagraph')
          paste('<div>\n<p><strong>三等奖</strong></p>\n<p><br></p>\n</div>', '三等奖')
          noBlankBlocks()
          assert(editor().querySelector('strong,b')?.textContent === '三等奖', '加粗格式丢失')
          assert(editor().textContent === '已有内容三等奖', '粘贴正文不正确')
          assertTwoAdjacentLines()
          document.execCommand('insertText', false, '后续')
          assert(editor().textContent === '已有内容三等奖后续', '粘贴后光标不在文本末尾')
          assertTwoAdjacentLines()
        }],
        ['纯文本末尾换行不新增空行', async () => {
          await reset('<p>已有内容</p>')
          document.execCommand('insertParagraph')
          paste('', '三等奖\r\n')
          noBlankBlocks()
          assert(editor().textContent === '已有内容三等奖', '纯文本粘贴正文不正确')
          assertTwoAdjacentLines()
        }],
        ['句中粘贴段落包装文字不拆行', async () => {
          await reset('<p>获得</p>')
          paste('<p>三等奖</p><p><br></p>', '三等奖')
          assert(editor().innerText === '获得三等奖', '粘贴将同一句话拆行')
        }],
        ['列表新行粘贴不会嵌套或新增空项目', async () => {
          await reset('<ul><li>第一项</li></ul>')
          document.execCommand('insertParagraph')
          paste('<ul><li><b>三等奖</b></li><li><br></li></ul>', '三等奖')
          noBlankBlocks()
          assert(editor().querySelectorAll('ul').length === 1, '单行粘贴新增嵌套列表')
          assert(editor().querySelectorAll('li').length === 2, '列表行数不正确')
          assert(editor().querySelectorAll('li')[1].textContent === '三等奖', '文字没有粘贴到当前列表项')
        }],
        ['多段粘贴保留段落和格式，移除剪贴板空尾段', async () => {
          await reset()
          paste('<div style="text-align:left">\n<p><strong>第一条</strong></p>\n<p>第二条</p>\n<p><br></p>\n</div>', '第一条\n第二条\n')
          noBlankBlocks()
          assert(editor().textContent === '第一条第二条', '多段粘贴正文不正确')
          assertTwoAdjacentLines()
          assert(Boolean(editor().querySelector('strong')), '多段粘贴丢失格式')
        }],
        ['HTML 单行无纯文本格式也不拆行', async () => {
          await reset('<p>获得</p>')
          paste('<p><em>三等奖</em></p><p><br></p>')
          assert(editor().innerText === '获得三等奖', 'HTML 单行被当成新段落')
        }],
        ['保留用户在多段内容中间的空行', async () => {
          await reset()
          paste('<p>第一条</p><p><br></p><p>第二条</p>', '第一条\n\n第二条')
          assert(editor().querySelectorAll('p').length === 3, '用户原有段落或中间空行被移除')
        }],
        ['单次粘贴支持撤销与重做', async () => {
          await reset('<p>获得</p>')
          paste('<p><strong>三等奖</strong></p>', '三等奖')
          document.execCommand('undo')
          assert(editor().innerText === '获得', '撤销粘贴失败')
          document.execCommand('redo')
          assert(editor().innerText === '获得三等奖', '重做粘贴失败')
        }],
        ['粘贴仍然过滤脚本、事件属性与危险链接', async () => {
          await reset()
          paste('<p onclick="alert(1)"><a href="javascript:alert(1)">三等奖</a><script>alert(1)</script></p>', '三等奖')
          assert(!editor().querySelector('script,[onclick],a[href^="javascript:"]'), '危险内容未过滤')
          assert(editor().innerText === '三等奖', '安全处理改变正文')
        }],
      ]
      for (const [name, test] of cases) {
        try { await test(); results.value.push(`PASS ${name}`) }
        catch (error) { results.value.push(`FAIL ${name} — ${error.message}`) }
      }
      running.value = false
    }
    return () => h('main', [
      h('button', { onClick: run, disabled: running.value }, running.value ? '运行中' : '运行粘贴检查'),
      h('button', { onClick: async () => { await reset('<p>已有内容</p>'); document.execCommand('insertParagraph') } }, '准备换行粘贴'),
      h('pre', { role: 'status' }, results.value.join('\n')),
      h(RichTextEditor, { ref: component, modelValue: value.value, 'onUpdate:modelValue': html => { value.value = html }, placeholder: '粘贴验证编辑器' }),
      h('pre', { 'data-testid': 'saved-html' }, value.value),
    ])
  },
}).use(BaseComponents).use(ElementPlus).mount('#app')
