import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const consumer = resolve(Bun.argv[2] ?? '.')
const manifestPath = Bun.argv[3] ?? 'package.json'
const manifest = JSON.parse(readFileSync(resolve(consumer, manifestPath), 'utf8'))
const pin = manifest.dependencies['@nebula/runtime-ui'] as string
if (!pin.startsWith('file:')) throw new Error('Expected an immutable vendored package')
const archive = resolve(consumer, manifestPath, '..', pin.slice(5))
const digest = createHash('sha256').update(readFileSync(archive)).digest('hex')
const sums = readFileSync(resolve(consumer, 'vendor/SHA256SUMS'), 'utf8').split('\n')
if (!sums.some(line => line.startsWith(digest + '  ') && archive.endsWith(line.slice(66)))) throw new Error('Package checksum mismatch')
const tar = (args: string[]) => {
  const result = Bun.spawnSync(['tar', ...args, archive], { stdout: 'pipe', stderr: 'pipe' })
  if (result.exitCode) throw new Error(result.stderr.toString())
  return result.stdout.toString()
}
const files = tar(['-tzf']).trim().split('\n')
if (files.some(file => /(^|\/)src\/|src-tauri|node_modules/.test(file))) throw new Error('Package contains source/native dependencies')
const result = Bun.spawnSync(['tar', '-xOf', archive, 'package/package.json'])
if (result.exitCode) throw new Error('Missing package manifest')
const pkg = JSON.parse(result.stdout.toString())
if (!pkg.private || pkg.name !== '@nebula/runtime-ui') throw new Error('Package must remain private')
for (const entry of Object.values(pkg.exports) as (string | { types: string; import: string })[]) {
  for (const path of typeof entry === 'string' ? [entry] : [entry.types, entry.import]) {
    if (!files.includes('package/' + path.replace(/^\.\//, ''))) throw new Error(`Missing export ${path}`)
  }
}
if (Object.keys(pkg.dependencies).some(name => name.startsWith('@tauri-apps/') || name.startsWith('@nebula-cloud/'))) throw new Error('Host dependencies leaked into UI')
if (!pkg.peerDependencies.react || !pkg.peerDependencies['react-dom']) throw new Error('React must be a peer dependency')
console.log(`Verified private UI ${pkg.version} ${digest}`)
