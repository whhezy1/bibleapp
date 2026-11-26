import { mkdir, readFile } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('assets', { recursive: true })

const icon = await readFile('assets/icon-source.svg', 'utf8')
await sharp(Buffer.from(icon)).resize(1024, 1024).png().toFile('assets/icon.png')

const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="#000000"/>
  <g transform="translate(996 770)">
    <rect width="740" height="740" rx="160" fill="#000000" stroke="#ffffff" stroke-width="20"/>
    <path d="M370 214c-60-46-130-59-202-48v357c72-11 142 2 202 47 60-45 130-58 202-47V166c-72-11-142 2-202 48Z" fill="#ffffff"/>
    <path d="M370 214v356" stroke="#f97316" stroke-width="37" stroke-linecap="round"/>
    <path d="M248 289h69M248 359h69M463 289h69M463 359h69" stroke="#000000" stroke-opacity="0.72" stroke-width="23" stroke-linecap="round"/>
    <path d="M185 607h370" stroke="#f97316" stroke-width="35" stroke-linecap="round"/>
  </g>
  <text x="1366" y="1900" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="170" font-weight="900" letter-spacing="46" fill="#ffffff">SELAH</text>
  <text x="1366" y="2010" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="600" letter-spacing="14" fill="#ffffff" fill-opacity="0.68">BIBLE · STORIES · STUDY</text>
  <rect x="1171" y="2070" width="390" height="16" rx="8" fill="#f97316"/>
</svg>`

await sharp(Buffer.from(splash)).resize(2732, 2732).png().toFile('assets/splash.png')
console.log('Generated assets/icon.png and assets/splash.png')
