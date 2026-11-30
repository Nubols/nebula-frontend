import { expect, test } from 'bun:test'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

for (const scenario of ['invalid-version', 'existing-archive', 'invalid-consumer', 'existing-prerelease']) {
  test(`package preflight preserves files for ${scenario}`, () => {
    const directory = mkdtempSync(join(tmpdir(), 'nebula-package-version-'))
    try {
      const root = join(directory, 'ui')
      const consumer = join(directory, 'host')
      mkdirSync(join(root, 'scripts'), { recursive: true })
      mkdirSync(join(consumer, 'vendor'), { recursive: true })
      copyFileSync(resolve(import.meta.dir, '../scripts/package-local.ts'), join(root, 'scripts/package-local.ts'))
      const producer = JSON.stringify({ name: '@nebula/runtime-ui', version: '0.1.277' })
      const host = JSON.stringify({ dependencies: scenario === 'invalid-consumer' ? {} : { '@nebula/runtime-ui': 'file:vendor/old.tgz' } })
      writeFileSync(join(root, 'package.json'), producer)
      writeFileSync(join(consumer, 'package.json'), host)
      const archive = join(consumer, scenario === 'existing-prerelease' ? 'vendor/nebula-runtime-ui-0.2.0-rc.1.tgz' : 'vendor/nebula-runtime-ui-0.2.0.tgz')
      if (scenario === 'existing-archive' || scenario === 'existing-prerelease') writeFileSync(archive, 'immutable')
      const version = scenario === 'invalid-version' ? 'banana' : scenario === 'existing-prerelease' ? 'v0.2.0-rc.1' : 'v0.2.0'
      const result = Bun.spawnSync([process.execPath, join(root, 'scripts/package-local.ts'), '--version', version, consumer], { stdout: 'pipe', stderr: 'pipe' })
      expect(result.exitCode).not.toBe(0)
      const expected = scenario === 'invalid-version' ? 'Expected --version' : (scenario === 'existing-archive' || scenario === 'existing-prerelease') ? 'Refusing to overwrite UI archive' : 'Not a runtime UI consumer'
      expect(result.stderr.toString()).toContain(expected)
      expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe(producer)
      expect(readFileSync(join(consumer, 'package.json'), 'utf8')).toBe(host)
      if (scenario === 'existing-archive' || scenario === 'existing-prerelease') expect(readFileSync(archive, 'utf8')).toBe('immutable')
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
}
