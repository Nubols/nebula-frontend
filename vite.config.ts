import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const external = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.peerDependencies ?? {})]
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  build: command === 'build' ? {
    lib: {
      entry: {
        index: resolve('src/runtime/index.ts'),
        primitives: resolve('src/runtime/primitives.ts'),
        workspace: resolve('src/runtime/workspace.ts'),
        dashboard: resolve('src/dashboard/index.ts'),
        transport: resolve('src/runtime/transport.ts'),
        testing: resolve('src/runtime/mockRuntime.ts'),
        brand: resolve('src/components/ui/NebulaMark.tsx'),
        shader: resolve('src/components/shader/NebulaBackground.tsx'),
        theme: resolve('src/theme/theme.ts'),
        code: resolve('src/components/ui/code-block.tsx'),
      },
      formats: ['es'],
      fileName: (_format, entry) => `${entry}.js`,
      cssFileName: 'runtime-ui',
    },
    rolldownOptions: { external: (id: string) => external.some(name => id === name || id.startsWith(`${name}/`)) },
    sourcemap: true,
  } : undefined,
}))
