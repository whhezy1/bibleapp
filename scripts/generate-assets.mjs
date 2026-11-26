import { mkdir, readFile } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('assets', { recursive: true })

const icon = await readFile('assets/icon-source.svg', 'utf8')
await sharp(Buffer.from(icon)).resize(1024, 1024).png().toFile('assets/icon.png')

const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="#FFF8F0"/>
  <g transform="translate(956 850)">
    <rect width="820" height="820" rx="180" fill="#f97316"/>
    <rect x="154" y="115" width="512" height="589" rx="58" fill="none" stroke="#ffffff" stroke-width="38"/>
    <path d="M256 243h307M256 358h307M256 473h218" fill="none" stroke="#ffffff" stroke-width="35" stroke-linecap="round"/>
    <path d="M410 115v589" stroke="#ffffff" stroke-width="19" opacity="0.55"/>
  </g>
  <text x="1366" y="1900" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="170" font-weight="900" letter-spacing="46" fill="#3B1E0B">SELAH</text>
  <text x="1366" y="2010" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="600" letter-spacing="14" fill="#966845">BIBLE · STORIES · STUDY</text>
</svg>`

await sharp(Buffer.from(splash)).resize(2732, 2732).png().toFile('assets/splash.png')
console.log('Generated assets/icon.png and assets/splash.png')
