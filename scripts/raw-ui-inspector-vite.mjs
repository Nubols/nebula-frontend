import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import ts from 'typescript'
import { rawCreatedControl, rawJsxControl } from './raw-ui.mjs'

const endpoint = '/__nebula_raw_ui_inspector.mjs'
const marker = 'data-ui-source'
const browserModule = new URL('./raw-ui-inspector-client.mjs', import.meta.url)
const normalize = path => path.replaceAll('\\', '/')

export function rawUiInspector(sources) {
  const roots = sources.map(({ name, path, exclude = [] }) => ({ name, path: normalize(resolve(path)), exclude }))

  return {
    name: 'nebula-raw-ui-inspector',
    apply: 'serve',
    enforce: 'pre',
    configureServer(server) {
      const script = readFileSync(browserModule)
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== endpoint) return next()
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        response.setHeader('Cache-Control', 'no-store')
        response.end(script)
      })
    },
    transformIndexHtml() {
      return [{ tag: 'script', attrs: { type: 'module', src: endpoint, async: true }, injectTo: 'body' }]
    },
    transform(code, id) {
      const path = normalize(id)
      if (!/\.[jt]sx?$/.test(path) || path.endsWith('.d.ts')) return
      const root = roots.find(root => path.startsWith(root.path + '/'))
      if (!root) return
      const localPath = normalize(relative(root.path, path))
      if (localPath.startsWith('preview/') || root.exclude.some(directory => localPath.startsWith(directory + '/'))) return

      const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true)
      const edits = []
      const motionNames = new Set()
      for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)
          || statement.moduleSpecifier.text !== 'framer-motion') continue
        const bindings = statement.importClause?.namedBindings
        if (bindings && ts.isNamedImports(bindings)) {
          for (const binding of bindings.elements) {
            if ((binding.propertyName ?? binding.name).text === 'motion') motionNames.add(binding.name.text)
          }
        }
      }

      function sourceLabel(node) {
        const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
        return `${root.name}/${localPath}:${line + 1}:${character + 1}`
      }

      function visit(node) {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const [receiver, tag] = node.tagName.getText(source).split('.')
          const motion = motionNames.has(receiver) && tag ? { module: 'framer-motion', name: 'motion.' + tag } : undefined
          if (rawJsxControl(node, source, motion)
            && !node.attributes.properties.some(attr => ts.isJsxAttribute(attr) && attr.name.getText(source) === marker)) {
            edits.push([node.attributes.end, ` ${marker}={${JSON.stringify(sourceLabel(node))}}`])
          }
        }
        if (ts.isCallExpression(node) && rawCreatedControl(node, source)
          && ts.isPropertyAccessExpression(node.expression)
          && /(?:^|\.)document$|\.ownerDocument$/.test(node.expression.expression.getText(source))) {
          edits.push([node.getStart(source), '(element => (element.setAttribute('
            + JSON.stringify(marker) + ', ' + JSON.stringify(sourceLabel(node)) + '), element))('])
          edits.push([node.end, ')'])
        }
        ts.forEachChild(node, visit)
      }
      visit(source)
      if (!edits.length) return
      const chunks = []
      let start = 0
      for (const [offset, addition] of edits.sort(([a], [b]) => a - b)) {
        chunks.push(code.slice(start, offset), addition)
        start = offset
      }
      chunks.push(code.slice(start))
      return { code: chunks.join(''), map: null }
    },
  }
}
