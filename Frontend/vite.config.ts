import { defineConfig } from 'vite'

export default defineConfig({
  // Improve build performance
  build: {
    target: 'ES2022',
    minify: 'esbuild',
    sourcemap: true,
    // Optimize chunk splitting
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  // Development server configuration
  server: {
    port: 3000,
    open: true,
    strictPort: false,
  },
  // Preview server configuration
  preview: {
    port: 4173,
  },
  // Path aliases (if needed in the future)
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
