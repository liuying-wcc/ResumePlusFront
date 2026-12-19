/**
 * Lay out real A4 pages once. Preview and PDF use these exact DOM pages;
 * Chromium never has to fragment a long table-cell layout itself.
 */
export function paginateResume(source, target) {
  target.replaceChildren()
  const sidebar = source.classList.contains('layout-sidebar')
  const pages = []

  function pageAt(index) {
    if (pages[index]) return pages[index]
    const page = source.cloneNode(false)
    page.classList.add('paginated-page')
    page.dataset.resumePage = String(index + 1)
    const columns = {}
    for (const key of sidebar ? ['sidebar', 'main'] : ['main']) {
      const column = document.createElement(key === 'sidebar' ? 'aside' : 'div')
      if (sidebar) column.className = key === 'sidebar' ? 'resume-sidebar' : 'resume-main'
      const flow = document.createElement('div')
      flow.className = 'resume-page-flow'
      column.append(flow)
      page.append(column)
      // The single-column page already owns its padding.
      if (!sidebar) column.className = 'resume-page-column'
      columns[key] = flow
    }
    target.append(page)
    const value = { page, columns }
    pages.push(value)
    return value
  }

  function fillColumn(origin, key) {
    let index = 0
    let flow = pageAt(index).columns[key]
    let fragment = null
    let section = null
    let continued = false
    let count = 0

    function newPage() {
      // Only a retained fragment consumes the heading. Failed layout probes are discarded.
      if (fragment) continued = true
      index += 1
      flow = pageAt(index).columns[key]
      fragment = null
      count = 0
    }

    function destination() {
      if (!section) return flow
      if (!fragment) {
        const node = section.cloneNode(false)
        if (!continued) node.append(section.querySelector(':scope > .section-title').cloneNode(true))
        const body = section.querySelector(':scope > .section-body').cloneNode(false)
        node.append(body)
        flow.append(node)
        fragment = { node, body, count: 0 }
      }
      return fragment.body
    }

    function insert(node, path) {
      let container = destination()
      for (const ancestor of path) {
        // Keep the module's wrappers (skills, rich text, editorial columns).
        let wrapper = container.lastElementChild
        if (!wrapper || wrapper.dataset.paginationWrapper !== ancestor.dataset.paginationKey) {
          wrapper = ancestor.cloneNode(false)
          wrapper.dataset.paginationWrapper = ancestor.dataset.paginationKey
          container.append(wrapper)
        }
        container = wrapper
      }
      container.append(node)
      return container
    }

    const fits = () => flow.scrollHeight <= flow.clientHeight + 1
    function discard(node) {
      let parent = node.parentElement
      node.remove()
      while (parent !== fragment?.body && parent !== flow && !parent.childNodes.length) {
        const next = parent.parentElement
        parent.remove()
        parent = next
      }
      if (fragment && !fragment.count) {
        fragment.node.remove()
        fragment = null
      }
    }

    function place(original, path = []) {
      let node = original.cloneNode(true)
      insert(node, path)
      if (!fits()) {
        discard(node)
        // Fill the remaining space with complete paragraphs/bullets before
        // moving an entire entry to the next page. Never leave metadata alone.
        if (count && !original.matches('.resume-header')) {
          const parts = splitToFit(original, candidate => {
            insert(candidate, path)
            const result = fits()
            discard(candidate)
            return result
          }, { partialPage: true, enoughBody: candidate => {
            insert(candidate, path)
            const body = candidate.matches('.rich-content') ? candidate : candidate.querySelector('.entry-desc,.entry-highlights')
            const lineHeight = body && Number.parseFloat(getComputedStyle(body).lineHeight)
            // offsetHeight stays in document units when the preview is scaled.
            const result = body && lineHeight > 0 && body.offsetHeight + 1 >= lineHeight * 3
            discard(candidate)
            return result
          } })
          if (parts) {
            insert(parts[0], path)
            newPage()
            place(parts[1], path)
            return
          }
        }
        if (count) newPage()
        node = original.cloneNode(true)
        insert(node, path)
        if (!fits()) {
          discard(node)
          // An oversized paragraph can also split at a Unicode-safe text
          // boundary on an empty page, preserving the remaining rich text.
          const [head, tail] = splitToFit(original, candidate => {
            insert(candidate, path)
            const result = fits()
            discard(candidate)
            return result
          })
          insert(head, path)
          count += 1
          if (fragment) fragment.count += 1
          newPage()
          place(tail, path)
          return
        }
      }
      count += 1
      if (fragment) fragment.count += 1
    }

    for (const child of origin.children) {
      if (child.matches('[data-resume-block=header],.resume-header')) {
        section = null
        fragment = null
        place(child)
        continue
      }
      for (const current of child.matches('.resume-section') ? [child] : child.querySelectorAll(':scope > .resume-section')) {
        section = current
        continued = false
        fragment = null
        const body = section.querySelector(':scope > .section-body')
        const items = semanticItems(body)
        for (const { node, path } of items) place(node, path)
      }
    }
  }

  if (sidebar) {
    fillColumn(source.querySelector(':scope > .resume-sidebar'), 'sidebar')
    fillColumn(source.querySelector(':scope > .resume-main'), 'main')
  } else {
    fillColumn(source, 'main')
  }
  pageAt(0)
  pages.forEach(({ page }, index) => {
    page.setAttribute('aria-label', `${source.getAttribute('aria-label')} 第 ${index + 1} 页 共 ${pages.length} 页`)
    page.dataset.pageLabel = `${index + 1} / ${pages.length}`
  })
  return pages.length
}

let wrapperId = 0
function semanticItems(container, path = []) {
  const result = []
  for (const node of container.children) {
    if (node.matches('.resume-entry,.rich-content') || !node.children.length) {
      result.push({ node, path })
    } else {
      node.dataset.paginationKey = String(++wrapperId)
      result.push(...semanticItems(node, [...path, node]))
    }
  }
  return result
}

function splitToFit(original, fits, { partialPage = false, enoughBody = () => true } = {}) {
  const node = original.cloneNode(true)
  // Explicit values keep ordered lists numbered correctly after splitting.
  node.querySelectorAll('ol').forEach(list => {
    let number = Number(list.getAttribute('start')) || 1
    for (const item of list.children) {
      if (item.tagName !== 'LI') continue
      number = Number(item.getAttribute('value')) || number
      item.setAttribute('value', String(number++))
    }
  })
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  const textNodes = []
  let total = 0
  while (walker.nextNode()) {
    textNodes.push({ node: walker.currentNode, start: total })
    total += walker.currentNode.length
  }
  const boundaries = [0]
  for (const char of node.textContent) boundaries.push(boundaries.at(-1) + char.length)

  const content = node.matches('.resume-entry')
    ? node.querySelector('.entry-desc,.entry-highlights')
    : node
  // An entry without body text (e.g. education) should stay together.
  if (partialPage && !content?.textContent.trim()) return null
  const prefix = document.createRange()
  prefix.selectNodeContents(node)
  if (content !== node && content) prefix.setEndBefore(content)
  const contentStart = content === node ? 0 : prefix.toString().length

  const blocks = content ? [...content.querySelectorAll('p,li,div,blockquote')]
    .filter(element => !element.querySelector('p,li,div,blockquote'))
    .map(element => {
      const range = document.createRange()
      range.selectNodeContents(node)
      range.setEndAfter(element)
      return { element, offset: range.toString().length }
    }).filter(({ offset }) => offset > contentStart && offset < total) : []
  const blockEnds = [...new Set(blocks.map(block => block.offset))].sort((a, b) => a - b)

  function halves(offset) {
    const point = textNodes.findLast(item => item.start < offset) || textNodes[0]
    const block = blocks.find(item => item.offset === offset)?.element
    const range = document.createRange()
    range.selectNodeContents(node)
    if (block) range.setEndAfter(block)
    else range.setEnd(point.node, offset - point.start)
    const head = node.cloneNode(false)
    head.append(range.cloneContents())
    range.selectNodeContents(node)
    if (block) range.setStartAfter(block)
    else range.setStart(point.node, offset - point.start)
    const tail = node.cloneNode(false)
    tail.append(range.cloneContents())
    // Range already contains exactly the unprinted remainder of this entry.
    return [head, tail]
  }

  // On a partially occupied page split only after a complete body paragraph
  // or list item. Heading/date/subtitle offsets are deliberately excluded.
  if (partialPage) {
    let low = 0, high = blockEnds.length - 1, best = -1
    while (low <= high) {
      const middle = Math.floor((low + high) / 2)
      if (fits(halves(blockEnds[middle])[0])) { best = middle; low = middle + 1 }
      else high = middle - 1
    }
    if (best >= 0) {
      const result = halves(blockEnds[best])
      const headContent = node.matches('.resume-entry') ? result[0].querySelector('.entry-desc,.entry-highlights') : result[0]
      if (headContent?.textContent.trim() && result[1].textContent.length < original.textContent.length) return result
    }
  }

  let low = 1, high = boundaries.length - 2, best = 0
  while (low <= high && textNodes.length) {
    const middle = Math.floor((low + high) / 2)
    if (fits(halves(boundaries[middle])[0])) { best = middle; low = middle + 1 }
    else high = middle - 1
  }
  if (!best) {
    if (partialPage) return null
    throw new Error('单个内容块超出纸张范围，请缩短内容或调整模板边距')
  }

  // Prefer an existing paragraph/list-item boundary over cutting a bullet.
  const maxOffset = boundaries[best]
  const ends = blockEnds.filter(offset => offset > maxOffset * .65 && offset <= maxOffset)
  const offset = Math.max(...ends, 0) || maxOffset
  const result = halves(offset)
  if (partialPage && (offset <= contentStart || !enoughBody(result[0]))) return null
  if (result[1].textContent.length >= original.textContent.length) {
    if (partialPage) return null
    throw new Error('内容块无法安全分页，请缩短标题或调整模板')
  }
  return result
}

// Only work with detached copies of the sanitized document, before page breaks.
// Match unchanged runs first. Bound memory for long pasted text.
function changedRuns(a, b) {
  let start = 0, endA = a.length, endB = b.length
  while (start < endA && start < endB && a[start] === b[start]) start++
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  const height = endA - start, width = endB - start
  if (!height && !width) return []
  if (!height || !width || height * width > 1500000) return [[start, endA, start, endB]]
  const stride = width + 1
  const lengths = new Uint32Array((height + 1) * stride)
  for (let i = height - 1; i >= 0; i--) {
    for (let j = width - 1; j >= 0; j--) {
      const k = i * stride + j
      lengths[k] = a[i + start] === b[j + start]
        ? lengths[k + stride + 1] + 1 : Math.max(lengths[k + stride], lengths[k + 1])
    }
  }
  const runs = []
  let i = start, j = start
  while (i < endA || j < endB) {
    if (i < endA && j < endB && a[i] === b[j]) { i++; j++; continue }
    const left = i, right = j
    while (i < endA || j < endB) {
      if (i < endA && j < endB && a[i] === b[j]) break
      const k = (i - start) * stride + j - start
      if (j === endB || (i < endA && lengths[k + stride] >= lengths[k + 1])) i++
      else j++
    }
    runs.push([left, i, right, j])
  }
  return runs
}

function mark(node, id, type) {
  node.dataset.change = String(id)
  node.classList.add('diff-' + type)
  return node
}

// Walk text nodes instead of rewriting HTML, so inline styling and list counters survive.
function compareText(before, after, label, labels) {
  if (before.textContent === after.textContent) return
  // Keep edits within their original paragraph, list item or styled span.
  const children = [...after.childNodes]
  if (children.length && before.childNodes.length === children.length &&
      children.every((node, i) => node.nodeType === Node.ELEMENT_NODE &&
        before.childNodes[i].nodeName === node.nodeName)) {
    children.forEach((node, i) => compareText(before.childNodes[i], node, label, labels))
    return
  }
  const a = Array.from(before.textContent), b = Array.from(after.textContent)
  const runs = changedRuns(a, b)
  const ids = runs.map(() => labels.push(label) - 1)
  const walker = document.createTreeWalker(after, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  if (!nodes.length) {
    const deleted = mark(document.createElement('del'), ids[0], 'remove')
    deleted.textContent = before.textContent
    after.append(deleted)
    return
  }
  let offset = 0, cursor = 0
  for (const node of nodes) {
    const end = offset + Array.from(node.data).length
    const fragment = document.createDocumentFragment()
    let pos = offset
    while (cursor < runs.length) {
      const [left, right, from, to] = runs[cursor]
      const id = ids[cursor]
      if (from >= end && node !== nodes.at(-1)) break
      if (pos < from) fragment.append(b.slice(pos, from).join(''))
      if (from >= offset && right > left) {
        const deleted = mark(document.createElement('del'), id, 'remove')
        deleted.textContent = a.slice(left, right).join('')
        fragment.append(deleted)
      }
      pos = Math.min(end, to)
      if (pos > Math.max(from, offset)) {
        const added = mark(document.createElement('ins'), id, 'add')
        added.textContent = b.slice(Math.max(from, offset), pos).join('')
        fragment.append(added)
      }
      if (to > end) break
      cursor++
    }
    if (pos < end) fragment.append(b.slice(pos, end).join(''))
    node.replaceWith(fragment)
    offset = end
  }
}

function compareField(before, after, selector, label, labels) {
  const old = before.querySelector(selector), next = after.querySelector(selector)
  if (old && next) compareText(old, next, label, labels)
  else if (next) mark(next, labels.push(label) - 1, 'add')
  else if (old) {
    const parent = after.querySelector('.entry-content,.reference-identity,.resume-identity') || after
    parent.append(mark(old.cloneNode(true), labels.push(label) - 1, 'remove'))
  }
}

function compareEntries(before, after, title, labels) {
  const old = [...before.querySelectorAll('.resume-entry')]
  const next = [...after.querySelectorAll('.resume-entry')]
  const key = row => row.querySelector('.entry-name')?.textContent || row.textContent
  const fields = {
    '.entry-name': '名称', '.entry-date': '时间', '.entry-sub': '详细信息',
    '.entry-url': '链接', '.entry-desc': '描述', '.entry-highlights': '项目亮点',
  }
  function pair(i, j) {
    const label = title + ' · 第' + (j + 1) + '条'
    for (const [selector, name] of Object.entries(fields))
      compareField(old[i], next[j], selector, label + ' · ' + name, labels)
  }
  // Prefer unique titles for alignment; disambiguate repeated names using the full entry.
  const keys = rows => {
    const names = rows.map(key)
    const counts = new Map()
    for (const name of names) counts.set(name, (counts.get(name) || 0) + 1)
    return names.map((name, i) => counts.get(name) === 1 ? name : rows[i].textContent)
  }
  let previous = 0, current = 0
  for (const [left, right, from, to] of changedRuns(keys(old), keys(next))) {
    while (previous < left) pair(previous++, current++)
    const pairs = Math.min(right - left, to - from)
    for (let k = 0; k < pairs; k++) pair(left + k, from + k)
    previous = right
    current = to
    for (let i = left + pairs; i < right; i++) {
      const removed = mark(old[i].cloneNode(true), labels.push(title + ' · 删除第' + (i + 1) + '条') - 1, 'remove')
      next[0].parentNode.insertBefore(removed, next[to] || null)
    }
    for (let j = from + pairs; j < to; j++)
      mark(next[j], labels.push(title + ' · 新增第' + (j + 1) + '条') - 1, 'add')
  }
  while (previous < old.length) pair(previous++, current++)
}

export function compareResume(official, candidate) {
  const article = candidate.cloneNode(true)
  const labels = []
  const oldHeader = official.querySelector('.resume-header')
  const header = article.querySelector('.resume-header')
  if (oldHeader && header) {
    compareField(oldHeader, header, '.resume-name', '姓名', labels)
    compareField(oldHeader, header, '.resume-position,.reference-position', '求职意向', labels)
    compareField(oldHeader, header, '.resume-intent', '求职信息', labels)
    compareField(oldHeader, header, '.resume-contact,.reference-contacts', '联系方式', labels)
  }

  const sections = root => [...root.querySelectorAll('.resume-section')]
  const previous = sections(official)
  const next = sections(article)
  const key = section => section.dataset.sectionKey
  const title = section => section.querySelector('.section-title')?.firstElementChild?.textContent.trim() || '简历模块'
  const byKey = new Map(previous.map(s => [key(s), s]))
  const targets = new Map(next.map(s => [key(s), s]))
  for (const section of next) {
    const old = byKey.get(key(section))
    const name = title(section)
    if (!old) {
      mark(section, labels.push(name + ' · 新增') - 1, 'add')
      continue
    }
    compareText(old.querySelector('.section-title'), section.querySelector('.section-title'), name + ' · 标题', labels)
    if (old.querySelector('.resume-entry') && section.querySelector('.resume-entry'))
      compareEntries(old, section, name, labels)
    else compareText(old.querySelector('.section-body'), section.querySelector('.section-body'), name, labels)
  }
  previous.forEach((section, i) => {
    if (targets.has(key(section))) return
    const deleted = mark(section.cloneNode(true), labels.push(title(section) + ' · 删除') - 1, 'remove')
    const anchor = previous.slice(i + 1).map(s => targets.get(key(s))).find(Boolean)
    if (anchor) anchor.before(deleted)
    else (article.querySelector('.resume-main .resume-sections,.resume-sections') || article).append(deleted)
  })
  // Sort the navigator by actual visual order, including deleted modules.
  const order = [...new Set([...article.querySelectorAll('[data-change]')].map(n => n.dataset.change))]
  const positions = new Map(order.map((id, i) => [id, i]))
  for (const node of article.querySelectorAll('[data-change]')) node.dataset.change = positions.get(node.dataset.change)
  return { article, labels: order.map(id => labels[id]) }
}
