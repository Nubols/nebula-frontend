import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { rawCreatedControl, rawJsxControl } from './raw-ui.mjs'

const frontend = fileURLToPath(new URL('../', import.meta.url))
const sharedUi = resolve(frontend, 'src/components/ui')
const directories = process.argv.slice(2)
const files = new Set<string>()

function walk(directory: string) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['node_modules', 'dist', 'preview', 'assets', 'content'].includes(entry.name)) continue
    const path = join(directory, entry.name)
    if (entry.isDirectory()) walk(path)
    else if (entry.isFile() && /\.[jt]sx?$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) files.add(path)
  }
}

for (const directory of directories.length ? directories : [resolve(frontend, 'src')]) walk(resolve(directory))
const program = ts.createProgram([...files], { allowJs: true, noResolve: true, noLib: true, types: [], jsx: ts.JsxEmit.Preserve })
const checker = program.getTypeChecker()
const entries: string[] = []

function sharedExports(entry: string) {
  const source = ts.createSourceFile(entry, readFileSync(resolve(frontend, entry), 'utf8'), ts.ScriptTarget.Latest)
  return new Set(source.statements.flatMap(statement =>
    ts.isExportDeclaration(statement)
    && statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)
    && statement.moduleSpecifier.text.startsWith('#nubols/components/ui/')
    && statement.exportClause && ts.isNamedExports(statement.exportClause) && !statement.isTypeOnly
      ? statement.exportClause.elements.filter(item => !item.isTypeOnly).map(item => item.name.text)
      : [],
  ))
}

const packageExports = new Map([
  ['@nebula/runtime-ui', sharedExports('src/runtime/index.ts')],
  ['@nebula/runtime-ui/primitives', sharedExports('src/runtime/primitives.ts')],
  ['@nebula/runtime-ui/code', new Set(['CodeBlock', 'CopyButton'])],
  ['@nebula/runtime-ui/brand', new Set(['NebulaMark'])],
])

function moduleName(node: ts.Node) {
  for (let parent: ts.Node | undefined = node; parent; parent = parent.parent) {
    if (ts.isImportDeclaration(parent) && ts.isStringLiteral(parent.moduleSpecifier)) return parent.moduleSpecifier.text
  }
}

function isSharedFile(path: string) {
  return path.startsWith(sharedUi + '/')
}

function knownImport(module: string, name: string, filename: string, seen = new Set<string>()): boolean {
  if (packageExports.get(module)?.has(name)) return true
  if (module === 'react') return ['Fragment', 'Suspense', 'StrictMode', 'Activity'].includes(name)
  if (module === 'lucide-react' || module.startsWith('react-icons/')) return true
  if (module === 'framer-motion' && name === 'AnimatePresence') return true
  if (filename.startsWith(frontend) && module.startsWith('#nubols/components/ui/')) return true
  if (!module.startsWith('.')) return false

  const target = resolve(dirname(filename), module)
  if (isSharedFile(target)) return true
  const candidates = [target, target.replace(/\.js$/, '.ts'), target.replace(/\.js$/, '.tsx'),
    target + '.ts', target + '.tsx', join(target, 'index.ts'), join(target, 'index.tsx')]
  const source = candidates.map(path => program.getSourceFile(path)).find(Boolean)
  if (!source) return false

  const key = source.fileName + ':' + name
  if (seen.has(key)) return false
  seen.add(key)
  for (const statement of source.statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue
    const exported = statement.exportClause && ts.isNamedExports(statement.exportClause)
      ? statement.exportClause.elements.find(item => !item.isTypeOnly && item.name.text === name)
      : undefined
    const module = statement.moduleSpecifier
    if (module && ts.isStringLiteral(module) && (!statement.exportClause || exported)
      && knownImport(module.text, exported?.propertyName?.text ?? name, source.fileName, seen)) return true
    if (!module && exported) {
      const local = binding(exported.propertyName ?? exported.name)
      if (local && knownImport(local.module, local.name, source.fileName, seen)) return true
    }
  }
  return false
}

function binding(node: ts.Node, seen = new Set<ts.Symbol>()): { module: string; name: string } | undefined {
  if (ts.isPropertyAccessExpression(node)) {
    if (ts.isIdentifier(node.expression)) {
      const symbol = checker.getSymbolAtLocation(node.expression)
      const declaration = symbol?.declarations?.find(ts.isNamespaceImport)
      const module = declaration && moduleName(declaration)
      if (module) return { module, name: node.name.text }
    }
    const parent = binding(node.expression, seen)
    return parent && { module: parent.module, name: parent.name + '.' + node.name.text }
  }
  if (!ts.isIdentifier(node)) return
  const symbol = checker.getSymbolAtLocation(node)
  if (!symbol || seen.has(symbol)) return
  seen.add(symbol)
  for (const declaration of symbol.declarations ?? []) {
    if (ts.isImportSpecifier(declaration) || ts.isImportClause(declaration)) {
      const module = moduleName(declaration)
      const name = ts.isImportSpecifier(declaration) ? (declaration.propertyName ?? declaration.name).text : 'default'
      if (module) return { module, name }
    }
    if (ts.isVariableDeclaration(declaration) && declaration.initializer) return binding(declaration.initializer, seen)
  }
}

function scan(source: ts.SourceFile) {
  const path = relative(process.cwd(), source.fileName)
  const withinPrimitive = isSharedFile(source.fileName)
  function report(node: ts.Node, kind: string, detail: string) {
    const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
    entries.push(`${path}:${line + 1}:${character + 1}  ${kind}  ${detail}`)
  }

  function visit(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source)
      const imported = binding(node.tagName)
      const animated = imported?.module === 'framer-motion' && /^motion\.[a-z]/.test(imported.name)
      const raw = rawJsxControl(node, source, imported)
      if (raw) {
        report(node, withinPrimitive ? 'raw in shared primitive' : 'raw control', raw)
      } else if (!animated && (/^[A-Z]/.test(tag) || tag.includes('.') || tag.includes('-'))
        && (!imported || !knownImport(imported.module, imported.name, source.fileName))
        && !(withinPrimitive && ts.isIdentifier(node.tagName) && checker.getSymbolAtLocation(node.tagName)?.declarations?.some(declaration => declaration.getSourceFile() === source))) {
        report(node, 'custom component', `<${tag}>${imported ? ' from ' + imported.module : ''}`)
      }
    }

    const raw = rawCreatedControl(node, source)
    if (raw) report(node, withinPrimitive ? 'raw in shared primitive' : 'raw control', raw)
    ts.forEachChild(node, visit)
  }
  visit(source)
}

for (const path of [...files].sort()) {
  const source = program.getSourceFile(path)
  if (source) scan(source)
}
console.log(entries.join('\n'))
