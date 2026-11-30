import { expect, test } from 'bun:test'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

test('package consumer removes its temporary workspace when packing fails', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nebula-consumer-cleanup-'))
  try {
    const root = join(directory, 'repo')
    mkdirSync(join(root, 'scripts'), { recursive: true })
    copyFileSync(resolve(import.meta.dir, '../scripts/test-consumer.ts'), join(root, 'scripts/test-consumer.ts'))
    writeFileSync(join(root, 'package.json'), JSON.stringify({
      name: '@nebula/runtime-ui',
      version: '0.0.0',
      scripts: { prepack: 'exit 7' },
    }))
    const result = Bun.spawnSync([process.execPath, join(root, 'scripts/test-consumer.ts')], {
      env: { ...process.env, TMPDIR: directory, TMP: directory, TEMP: directory },
      stdout: 'pipe',
      stderr: 'pipe',
    })
    expect(result.exitCode).not.toBe(0)
    expect(result.stderr.toString()).toContain('Consumer verification failed')
    expect(readdirSync(directory)).toEqual(['repo'])
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
