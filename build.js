import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { WorkerConfigSchema } from '@cloudflare/config'
import { cleanBuildOutputDir, writeAssets, writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils'
import config from './cloudflare.config.ts'
import pug from 'pug'
import stylus from 'stylus'
import { build } from 'esbuild'
import lang from './src/data/zh-cn.json' with { type: 'json' }
import linkCategories from './src/data/links.js'

const root = process.cwd()
const worker = WorkerConfigSchema.parse(config.worker)
const [styles, bundle, logo] = await Promise.all([
  readFile('src/css/home.styl', 'utf8'),
  build({
    entryPoints: ['src/js/pages/home.js'],
    bundle: true,
    minify: true,
    target: 'es2020',
    write: false
  }),
  readFile('src/static/electerm.png', 'base64')
])

// Render one asset for the exact root route. No site assets use broker paths.
const css = stylus(styles).set('filename', 'src/css/home.styl').set('include css', true).render()
const js = bundle.outputFiles[0].text
const page = pug.renderFile('src/views/index.pug', {
  lang, linkCategories, css, js,
  icon: 'data:image/png;base64,' + logo,
  server: 'https://github.com/electerm/electerm-remote-server',
  dashboard: 'https://remote-status.electerm.org/'
})

// EthicalAds injects its own style element. Only the compiled script has inline permission.
const hash = createHash('sha256').update(js).digest('base64')
const policy = [
  "default-src 'none'",
  `script-src 'sha256-${hash}' https://www.googletagmanager.com https://media.ethicalads.io https://server.ethicalads.io/api/v1/decision/`,
  "style-src 'unsafe-inline'",
  'img-src data: https://*.ethicalads.io https://*.google-analytics.com https://*.googletagmanager.com',
  'connect-src https://remote-status.electerm.org https://*.ethicalads.io https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com',
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'"
].join('; ')

const headers = `/
  Content-Security-Policy: ${policy}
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
