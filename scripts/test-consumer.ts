import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'

const root = resolve(import.meta.dir, '..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const fixture = mkdtempSync(join(tmpdir(), 'nebula-package-consumer-'))
const run = (cwd: string, args: string[]) => {
  const result = Bun.spawnSync(args, { cwd, stdout: 'inherit', stderr: 'inherit' })
  if (result.exitCode !== 0) throw new Error(`Consumer verification failed: ${args.join(' ')}`)
}

try {
  run(root, [process.execPath, 'pm', 'pack', '--destination', fixture])
  writeFileSync(join(fixture, 'package.json'), JSON.stringify({
    private: true,
    type: 'module',
    dependencies: {
      '@nebula/runtime-ui': `file:nebula-runtime-ui-${pkg.version}.tgz`,
      react: pkg.peerDependencies.react,
      'react-dom': pkg.peerDependencies['react-dom'],
    },
    devDependencies: {
      vite: pkg.devDependencies.vite,
      typescript: pkg.devDependencies.typescript,
      '@types/react': pkg.devDependencies['@types/react'],
      '@types/react-dom': pkg.devDependencies['@types/react-dom'],
    },
  }))
  const source = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { RuntimeWorkspace } from '@nebula/runtime-ui/workspace';
import { PersonalDashboard } from '@nebula/runtime-ui/dashboard';
import { Button } from '@nebula/runtime-ui/primitives';
import { createLocalRuntimeTransport } from '@nebula/runtime-ui/transport';
import '@nebula/runtime-ui/styles.css';
const dataSource = { cacheKey: 'fixture', load: async () => { throw new Error('fixture'); } };
createRoot(document.getElementById('root')).render(<><Button>Package consumer</Button><PersonalDashboard dataSource={dataSource}/><RuntimeWorkspace transport={createLocalRuntimeTransport({origin:'/api'})}/></>);
`
  writeFileSync(join(fixture, 'index.html'), '<div id="root"></div><script type="module" src="/main.jsx"></script>')
  writeFileSync(join(fixture, 'main.jsx'), source)
  run(fixture, [process.execPath, 'install'])
  run(fixture, [process.execPath, 'x', '--no-install', 'vite', 'build'])

  writeFileSync(join(fixture, 'main.tsx'), source.replace(
    "document.getElementById('root')", "document.getElementById('root')!",
  ))
  // Load every declared code entry so declaration failures cannot hide behind a
  // JavaScript-only consumer or an untested package subpath.
  const entries = Object.entries(pkg.exports).filter(([, entry]) => typeof entry === 'object')
  writeFileSync(join(fixture, 'exports.ts'), entries.map(([path], index) =>
    `export * as entry${index} from '${pkg.name}${path === '.' ? '' : path.slice(1)}'`,
  ).join('\n'))
  writeFileSync(join(fixture, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'ES2023',
      lib: ['ES2023', 'DOM'],
      types: ['vite/client'],
      module: 'ESNext',
      moduleResolution: 'Bundler',
      jsx: 'react-jsx',
      strict: true,
      skipLibCheck: false,
      noEmit: true,
    },
    include: ['main.tsx', 'exports.ts'],
  }))
  run(fixture, [process.execPath, 'x', '--no-install', 'tsc', '--noEmit'])
  writeFileSync(join(fixture, 'index.html'), '<div id="root"></div><script type="module" src="/main.tsx"></script>')
  run(fixture, [process.execPath, 'x', '--no-install', 'vite', 'build'])
  console.log('Compiled package consumers passed: JavaScript and TypeScript.')
} finally {
  rmSync(fixture, { recursive: true, force: true })
}
