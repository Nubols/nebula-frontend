import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

// A private local scope: no registry login, publish, service restart, or rollout.
const root = resolve(import.meta.dir, '..')
const args = Bun.argv.slice(2)
const versionIndex = args.indexOf('--version')
let requestedVersion: string | undefined
if (versionIndex !== -1) {
  const value = args[versionIndex + 1]
  if (!value || !/^v?\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(value)) throw new Error('Expected --version major.minor.patch')
  requestedVersion = value.replace(/^v/, '')
  args.splice(versionIndex, 2)
}
if (args.some(arg => arg.startsWith('--'))) throw new Error('Unknown package option')
const consumers = args.map(path => resolve(path))
if (!consumers.length) throw new Error('Pass consumer repository paths to promote the same immutable archive.')
const packagePath = resolve(root, 'package.json')
const pkg = JSON.parse(readFileSync(packagePath, 'utf8'))
const run = (cwd: string, command: string[]) => {
  const result = Bun.spawnSync(command, { cwd, stdout: 'inherit', stderr: 'inherit' })
  if (result.exitCode !== 0) throw new Error(`Failed: ${command.join(' ')}`)
}
if (!/^\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(pkg.version)) throw new Error('Expected major.minor.patch version')
const [major, minor, patch] = pkg.version.split('-')[0].split('.').map(Number)
let next = patch + 1
const archiveRoot = resolve(root, 'artifacts')
const archiveExists = (version: string) => [archiveRoot, ...consumers.map(path => resolve(path, 'vendor'))]
  .some(path => existsSync(resolve(path, `nebula-runtime-ui-${version}.tgz`)))
let version = requestedVersion ?? `${major}.${minor}.${next}`
if (requestedVersion && archiveExists(version)) throw new Error(`Refusing to overwrite UI archive ${version}`)
while (!requestedVersion && archiveExists(version)) version = `${major}.${minor}.${++next}`
// Validate every destination before changing the producer version or building.
for (const consumer of consumers) {
  const manifestPath = resolve(consumer, existsSync(resolve(consumer, 'apps/web/package.json')) ? 'apps/web/package.json' : 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  if (typeof manifest.dependencies?.['@nebula/runtime-ui'] !== 'string') throw new Error(`Not a runtime UI consumer: ${consumer}`)
}
pkg.version = version
pkg.private = true
delete pkg.publishConfig
writeFileSync(packagePath, JSON.stringify(pkg, null, 2) + '\n')
run(root, [process.execPath, 'run', 'build'])
mkdirSync(archiveRoot, { recursive: true })
run(root, [process.execPath, 'pm', 'pack', '--destination', archiveRoot])
const name = `nebula-runtime-ui-${pkg.version}.tgz`
const archive = resolve(archiveRoot, name)
const digest = createHash('sha256').update(readFileSync(archive)).digest('hex')
for (const consumer of consumers) {
  const cloud = existsSync(resolve(consumer, 'apps/web/package.json'))
  const file = resolve(consumer, cloud ? 'apps/web/package.json' : 'package.json')
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  const vendor = resolve(consumer, 'vendor')
  mkdirSync(vendor, { recursive: true })
  const target = resolve(vendor, name)
  if (existsSync(target)) throw new Error(`Refusing to overwrite ${target}`)
  copyFileSync(archive, target)
  const sums = resolve(vendor, 'SHA256SUMS')
  const previous = existsSync(sums) ? readFileSync(sums, 'utf8').trimEnd() : ''
  writeFileSync(sums, `${previous ? previous + '\n' : ''}${digest}  vendor/${name}\n`)
  manifest.dependencies['@nebula/runtime-ui'] = `file:${cloud ? '../../' : ''}vendor/${name}`
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')
  const releaseFile = resolve(consumer, 'release/runtime.json')
  if (!cloud && existsSync(releaseFile)) {
    const release = JSON.parse(readFileSync(releaseFile, 'utf8'))
    release.uiVersion = pkg.version
    release.uiSha256 = digest
    writeFileSync(releaseFile, JSON.stringify(release, null, 2) + '\n')
  }
  run(consumer, [process.execPath, 'install'])
}
console.log(`Private package ${pkg.version}: ${digest}`)
