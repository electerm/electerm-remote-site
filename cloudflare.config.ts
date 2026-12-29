import { defineConfig, triggers } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'electerm-remote-site',
    compatibilityDate: '2026-12-29',
    workersDev: false,
    previewUrls: false,
    // An exact route keeps WebSocket upgrades and the status API on the broker.
    triggers: [
      triggers.fetch({ pattern: 'remote.electerm.org/', zone: 'electerm.org' })
    ],
    observability: {
      enabled: true,
      headSamplingRate: 0.05,
      traces: { enabled: true, headSamplingRate: 0.01 }
    }
  }
})
