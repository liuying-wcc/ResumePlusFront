import './component-primitives.css'
import { h } from 'vue'

// Functional components preserve the actual element as template-ref value.
// They introduce no wrapper nodes: scoped CSS, rich text selection, SVG namespaces,
// drag events, form semantics and A4 pagination keep their existing DOM contracts.
function primitive(name, defaultTag, tags, defaults = {}) {
  const allowed = new Set(tags)
  const component = (props, { attrs, slots }) => {
    const tag = allowed.has(props.as) ? props.as : defaultTag
    return h(tag, { ...defaults, ...attrs }, slots.default?.())
  }
  component.displayName = name
  component.props = { as: { type: String, default: defaultTag } }
  component.inheritAttrs = false
  return component
}

export const AppBox = primitive('AppBox', 'div', ['div', 'main', 'section', 'article', 'header', 'footer', 'aside', 'nav', 'figure', 'figcaption', 'fieldset', 'legend'])
export const AppHeading = primitive('AppHeading', 'h2', ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
export const AppList = primitive('AppList', 'ul', ['ul', 'ol', 'dl'])
export const AppListItem = primitive('AppListItem', 'li', ['li', 'dt', 'dd'])
export const AppLabel = primitive('AppLabel', 'label', ['label'])
export const AppBreak = primitive('AppBreak', 'br', ['br', 'hr'])
export const AppGraphic = primitive('AppGraphic', 'svg', ['svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'use', 'symbol', 'text', 'title'])

const components = { AppBox, AppHeading, AppList, AppListItem, AppLabel, AppBreak, AppGraphic }
export default { install(app) { for (const [name, component] of Object.entries(components)) app.component(name, component) } }
