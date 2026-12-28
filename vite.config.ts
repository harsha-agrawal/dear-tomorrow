import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The default build is a normal static site for Cloudflare Pages.
// `npm run build:preview` makes one self-contained HTML file (hash routing) for quick sharing.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'preview' ? [viteSingleFile()] : [])],
  define: { __BUILD__: JSON.stringify(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' IST') },
  // Do not add a long-lived cache rule for this folder: while a deploy rolls out, a missing file is answered with index.html, and browsers would keep that.
  build: { assetsDir: 'static', target: 'es2022', chunkSizeWarningLimit: 1200 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
}))
