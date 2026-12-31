import { createHash } from 'node:crypto'
import { cp, lstat, readFile, rm, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { WorkerConfigSchema } from '@cloudflare/config'
import { cleanBuildOutputDir, writeAssets, writeRootConfig, writeWorkerConfig } from '@cloudflare/build-output-utils'
import config, { isPublicName } from './cloudflare.config.ts'
import pug from 'pug'
import stylus from 'stylus'
import { build } from 'esbuild'
import lang from './src/data/zh-cn.json' with { type: 'json' }
import linkCategories from './src/data/links.js'

const root = process.cwd()
const worker = WorkerConfigSchema.parse(config.worker)
const icon = 'https://electerm.org/apple-touch-icon.png'
const [styles, bundle] = await Promise.all([
  readFile('src/css/home.styl', 'utf8'),
  build({
    entryPoints: ['src/js/pages/home.js'],
    bundle: true,
    minify: true,
    target: 'es2020',
    write: false
  })
])

// Keep the homepage self-contained. Only an explicit request downloads the installer.
const css = stylus(styles).set('filename', 'src/css/home.styl').set('include css', true).render()
const js = bundle.outputFiles[0].text
const page = pug.renderFile('src/views/index.pug', {
  lang, linkCategories, css, js,
  icon,
  installer: 'https://remote.electerm.org/scripts/deploy.sh',
  server: 'https://github.com/electerm/electerm-remote-server',
  dashboard: 'https://remote-status.electerm.org/'
})

// EthicalAds injects its own style element. Only the compiled script has inline permission.
const hash = createHash('sha256').update(js).digest('base64')
const policy = [
  "default-src 'none'",
  `script-src 'sha256-${hash}' https://www.googletagmanager.com https://media.ethicalads.io https://server.ethicalads.io/api/v1/decision/`,
  "style-src 'unsafe-inline'",
  `img-src ${icon} data: https://*.ethicalads.io https://*.google-analytics.com https://*.googletagmanager.com`,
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

/*.sh
  Content-Type: text/plain; charset=utf-8
  X-Content-Type-Options: nosniff
  Cache-Control: no-cache, no-transform
`

// Rebuild from source so deleted files disappear from both preview and deployment.
await rm('public', { recursive: true, force: true })
await cp('src/static', 'public', {
  recursive: true,
  async filter (source) {
    if (!isPublicName(basename(source))) return false
    if ((await lstat(source)).isSymbolicLink()) throw new Error('Cannot publish symlink: ' + source)
    return true
  }
})
await writeFile('public/index.html', page)
await writeFile('public/_headers', headers)
await cleanBuildOutputDir(root)
await writeRootConfig({ root, buildContext: { mode: 'production', isPreview: false } })
await writeWorkerConfig({ root, config: worker })
await writeAssets({ root, sourceDirectory: 'public' })
