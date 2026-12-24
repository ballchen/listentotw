import { mkdir, readFile, writeFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { SOUNDS, photoUrl } from './src/data/sounds.ts'

// Social networks only accept absolute image addresses; set this when building for a real domain.
const SITE_URL = (process.env.SITE_URL ?? '').replace(/\/$/, '')

/** Static hosts need a real file per route; each one also gets its own share title and description. */
function soundPages(): Plugin {
  let output = 'dist'
  return {
    name: 'sound-pages',
    apply: 'build',
    configResolved: (config) => void (output = config.build.outDir),
    transformIndexHtml: (html) => html.replace(/(property="og:image" content=")/, `$1${SITE_URL}`),
    async closeBundle() {
      const shell = await readFile(`${output}/index.html`, 'utf8')
      await Promise.all(
        SOUNDS.map(async (sound) => {
          const title = `${sound.name}｜聽見，福爾摩沙`
          const html = shell
            .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
            .replace(/(property="og:title" content=")[^"]*/, `$1${title}`)
            .replace(/(name="description" content=")[^"]*/, `$1${sound.opening.join('，')}`)
            .replace(/(property="og:description" content=")[^"]*/, `$1${sound.opening.join('，')}`)
            .replace(/(property="og:image" content=")[^"]*/, `$1${SITE_URL}${photoUrl(sound, 0)}`)
          const directory = `${output}/sound/${sound.slug}`
          await mkdir(directory, { recursive: true })
          await writeFile(`${directory}/index.html`, html)
        }),
      )
      await writeFile(`${output}/404.html`, shell)
    },
  }
}

export default defineConfig({ plugins: [react(), soundPages()] })
