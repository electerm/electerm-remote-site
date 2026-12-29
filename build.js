import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { WorkerConfigSchema } from '@cloudflare/config'
import { cleanBuildOutputDir, writeAssets, writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils'
import config from './cloudflare.config.ts'

const root = process.cwd()
const worker = WorkerConfigSchema.parse(config.worker)
const [template, css, js, logo] = await Promise.all([
  readFile('src/index.html', 'utf8'),
  readFile('src/style.css', 'utf8'),
  readFile('src/site.js', 'utf8'),
  readFile('src/electerm.png', 'base64')
])

// Everything loads from the exact root route. Never request assets from the broker.
const page = template
  .replaceAll('"electerm.png"', '"data:image/png;base64,' + logo + '"')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('<script src="site.js"></script>', () => '<script>' + js + '</script>')

function hash (source) {
  return "'sha256-" + createHash('sha256').update(source).digest('base64') + "'"
}

const headers = `/
  Content-Security-Policy: default-src 'none'; script-src ${hash(js)}; style-src ${hash(css)}; img-src data:; connect-src https://remote-status.electerm.org; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Cache-Control: public, max-age=60, no-transform
`

await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', page)
await writeFile('dist/_headers', headers)
await cleanBuildOutputDir(root)
await writeRootConfig({ root, buildContext: { mode: 'production', isPreview: false } })
await writeWorkerConfig({ root, config: worker })
await writeAssets({
  root,
  sourceDirectory: 'dist',
  filter: file => file === 'index.html' || file === '_headers'
})
