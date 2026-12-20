import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Dashboard importmap supplies these at runtime; never bundle a second React.
const HOST_MODULES = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  'lucide-react',
  '@kirocrew/app-sdk',
  '@kirocrew/app-sdk/ui',
]

export default defineConfig(({ command }) => ({
  plugins: [react()],
  define: command === 'build' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : undefined,
  build: {
    lib: {
      entry: 'src/startup.tsx',
      formats: ['es'],
      fileName: () => 'startup.mjs',
    },
    outDir: 'ui/dist',
    emptyOutDir: true,
    minify: false,
    sourcemap: false,
    rollupOptions: { external: HOST_MODULES },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    alias: {
      '@kirocrew/app-sdk': fileURLToPath(new URL('./src/__tests__/appSdkStub.ts', import.meta.url)),
    },
  },
}))
