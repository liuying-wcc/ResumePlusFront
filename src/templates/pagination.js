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
    let count = 0

    function newPage() {
      index += 1
      flow = pageAt(index).columns[key]
      fragment = null
      count = 0
    }

    function destination() {
      if (!section) return flow
      if (!fragment) {
        const node = section.cloneNode(false)
        const title = section.querySelector(':scope > .section-title').cloneNode(true)
        const body = section.querySelector(':scope > .section-body').cloneNode(false)
        node.append(title, body)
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
    if (node.matches('.resume-entry')) {
      // Repeat metadata only after the split has reached the description.
      // Otherwise a very long heading would be reinserted indefinitely.
      const description = node.querySelector('.entry-desc,.entry-highlights')
      const prefix = document.createRange()
      prefix.selectNodeContents(node)
      if (description) prefix.setEndBefore(description)
      const canRepeatHeading = description && offset > prefix.toString().length
      const content = tail.querySelector('.entry-content')
      const originalContent = node.querySelector('.entry-content')
      if (canRepeatHeading && content && originalContent) {
        // Identify semantic parts explicitly. UI libraries may prepend their own
        // class (e.g. el-text), so classList[0] is not a stable part identity.
        for (const selector of ['.entry-heading', '.entry-name', '.entry-sub', '.entry-url'].reverse()) {
          const part = originalContent.querySelector(`:scope > ${selector}`)
          if (part && !content.querySelector(`:scope > ${selector}`)) content.prepend(part.cloneNode(true))
        }
        const legacyDate = node.querySelector(':scope > .entry-date')
        if (legacyDate && !tail.querySelector('.entry-date')) tail.prepend(legacyDate.cloneNode(true))
        tail.classList.add('entry-continuation')
      }
    }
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
