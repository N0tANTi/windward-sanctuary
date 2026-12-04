import { createRequire } from 'node:module'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = path.dirname(fileURLToPath(import.meta.url))
const deps = path.resolve(root, '../moonmere_three')
const require = createRequire(path.join(deps, 'package.json'))
const args = process.argv.slice(2)
const hermit = args.includes('--hermit')
const audio = args.find((a) => !a.startsWith('--'))
if (args.some((a) => a.startsWith('--') && a !== '--hermit')) throw Error('Unknown build option')
const variant = hermit ? 'chaosheng' : 'intertidal'
const compiled = await require('esbuild').build({
  define: { __HERMIT__: String(hermit) },
  entryPoints: [path.join(root, 'scene.js')],
  nodePaths: [path.join(deps, 'node_modules')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  legalComments: 'inline'
})
const license = await readFile(path.join(deps, 'node_modules/three/LICENSE'), 'utf8')
const folder = path.resolve(root, '../../output', variant)
await mkdir(folder, { recursive: true })
const sound = audio ? 'data:audio/mp4;base64,' + (await readFile(audio)).toString('base64') : ''
const html = (await readFile(path.join(root, 'page.html'), 'utf8'))
  .replace('Intertidal · 岩岸潮池', hermit ? '潮生 · 寄居蟹' : 'Intertidal · 岩岸潮池')
  .replace('AUDIO_URI', sound)
  .replace(
    '/*SCRIPT*/',
    () => '/*\n' + license + '\n*/\n' + compiled.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  )
await writeFile(path.join(folder, variant + '.html'), html)
