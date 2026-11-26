import { cp, readFile, rm, writeFile } from 'node:fs/promises'

const manifest = {
  name: 'Selah — Bible, Stories & Study',
  short_name: 'Selah',
  description: 'A high-contrast Bible companion for daily reading, storytelling, memorization, and study.',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#FFF8F0',
  theme_color: '#f97316',
  icons: [
    { src: '/icons/icon-48.webp', type: 'image/webp', sizes: '48x48', purpose: 'any' },
    { src: '/icons/icon-72.webp', type: 'image/webp', sizes: '72x72', purpose: 'any' },
    { src: '/icons/icon-96.webp', type: 'image/webp', sizes: '96x96', purpose: 'any' },
    { src: '/icons/icon-128.webp', type: 'image/webp', sizes: '128x128', purpose: 'any' },
    { src: '/icons/icon-192.webp', type: 'image/webp', sizes: '192x192', purpose: 'any maskable' },
    { src: '/icons/icon-256.webp', type: 'image/webp', sizes: '256x256', purpose: 'any' },
    { src: '/icons/icon-512.webp', type: 'image/webp', sizes: '512x512', purpose: 'any maskable' },
  ],
}

await writeFile('public/manifest.webmanifest', `${JSON.stringify(manifest, null, 2)}\n`)

let html = await readFile('index.html', 'utf8')
html = html
  .replace(/<link rel="icon" href="[^"]+" type="[^"]+" \/>/, '<link rel="icon" href="/icons/icon-192.webp" type="image/webp" />')
  .replace(/<link rel="apple-touch-icon" href="[^"]+" \/>/, '<link rel="apple-touch-icon" href="/icons/icon-192.webp" />')
await writeFile('index.html', html)

await rm('public/icons', { recursive: true, force: true })
await cp('icons', 'public/icons', { recursive: true })
console.log('Restored PWA manifest, icon links, and public/icons')
