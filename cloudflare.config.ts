import { existsSync, readdirSync } from 'node:fs'
import { defineConfig, triggers } from 'cf/config'

export function isPublicName (name: string) {
  return !name.startsWith('.') || name === '.well-known'
}

// A hostname-wide wildcard would also take over the broker's WebSocket and API.
const paths = new Set([''])
const reserved = new Set(['api', 'v1', 'admin', 'healthz', 'index.html', '_headers', '_redirects'])
function addPath (name: string, folder = false) {
  if (reserved.has(name) || /[*?#]/.test(name)) {
    throw new Error('Reserved static path: ' + name)
  }
  paths.add(encodeURIComponent(name) + (folder ? '/*' : ''))
}

for (const entry of readdirSync('src/static', { withFileTypes: true })) {
  const { name } = entry
  if (!isPublicName(name)) continue
  addPath(name, entry.isDirectory())
  // Keep Cloudflare's automatic HTML redirects on this Worker.
  if (entry.isFile() && name.endsWith('.html')) addPath(name.slice(0, -5))
  if (entry.isDirectory() && existsSync(`src/static/${name}/index.html`)) addPath(name)
}

export default defineConfig({
  worker: {
    name: 'electerm-remote-site',
    compatibilityDate: '2026-12-29',
    workersDev: false,
    previewUrls: false,
    triggers: Array.from(paths, path => triggers.fetch({ pattern: 'remote.electerm.org/' + path, zone: 'electerm.org' })),
    observability: {
      enabled: true,
      headSamplingRate: 0.05,
      traces: { enabled: true, headSamplingRate: 0.01 }
    }
  }
})
