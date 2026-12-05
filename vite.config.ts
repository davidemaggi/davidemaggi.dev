import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

// The MonkeyProof RSS feed has no CORS headers: serve it from our own origin (mirrors docker/nginx.conf).
const blogFeedProxy = {
  '/feeds/monkeyproof.xml': {
    target: 'https://monkeyproof.dev',
    changeOrigin: true,
    rewrite: () => '/rss.xml',
  },
}

// Self-hosted Umami (cookieless), shared with monkeyproof.dev. Injected only into production builds
// and only active on `domains`, so dev, preview and github.io are never counted.
const analytics = {
  enabled: true,
  scriptUrl: 'https://stats.davidemaggi.dev/script.js',
  websiteId: '242f9058-c910-4eab-9e07-f7d06df6c49d', // Umami → Settings → Websites
  domains: ['davidemaggi.dev'],
}

const umami = (): Plugin => ({
  name: 'umami',
  apply: 'build',
  transformIndexHtml: () =>
    analytics.enabled && analytics.websiteId
      ? [
          {
            tag: 'script',
            injectTo: 'head',
            attrs: {
              defer: true,
              src: analytics.scriptUrl,
              'data-website-id': analytics.websiteId,
              'data-domains': analytics.domains.join(','),
              // Drop ?theme=&wallpaper= handoffs and hashes; honour Do Not Track.
              'data-exclude-search': 'true',
              'data-exclude-hash': 'true',
              'data-do-not-track': 'true',
            },
          },
        ]
      : [],
})

// https://vite.dev/config/
export default defineConfig({
  // Relative base keeps assets valid on both /<repo>/ (github.io) and / (custom domain)
  base: './',
  plugins: [react(), tailwindcss(), umami()],
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
    __APP_BUILD_DATE__: JSON.stringify(new Date().toISOString()),
  },
  server:{
    allowedHosts:['127.0.0.1','davidemba','davidemaggi.dev'],
    proxy: blogFeedProxy,
  },
  preview: {
    proxy: blogFeedProxy,
  }
})
