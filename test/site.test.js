import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { getWorkerDir } from '@cloudflare/build-output-utils'
import '../build.js'

const output = getWorkerDir(process.cwd())
const read = file => readFileSync(output + '/' + file, 'utf8')
const html = read('assets/index.html')
const headers = read('assets/_headers')

test('only the exact homepage is routed to this Worker', () => {
  const worker = JSON.parse(read('worker.config.json'))
  assert.equal(worker.name, 'electerm-remote-site')
  assert.deepEqual(worker.triggers, [
    { type: 'fetch', pattern: 'remote.electerm.org/', zone: 'electerm.org' }
  ])
  assert.equal(worker.domains, undefined)
  assert.equal(worker.workersDev, false)
  assert.equal(worker.previewUrls, false)
  assert.equal(worker.manifest, undefined)
})

test('the homepage needs no asset requests to the remote server', () => {
  assert.deepEqual(readdirSync(output + '/assets').sort(), ['_headers', 'index.html'])
  assert.doesNotMatch(html, /<script src|rel="stylesheet"|<img src="(?!data:)/)
  assert.match(html, /href="https:\/\/electerm.org\/zh-cn\/#downloads"/)
  assert.match(html, /https:\/\/remote-status.electerm.org\/api\/status/)
  const requests = html.match(/(?:fetch\('|href="|src=")[^'"]+/g)
  assert.ok(requests.every(url => !url.includes('/v1') && !url.includes('/admin') && !url.includes('/healthz')))
  assert.ok(!html.includes('new WebSocket'))
})

test('the content security policy permits the bundled code and public status feed', () => {
  assert.match(headers, /connect-src https:\/\/remote-status\.electerm\.org;/)
  for (const tag of ['script', 'style']) {
    const [, source] = html.match(new RegExp('<' + tag + '>([^]*?)</' + tag + '>'))
    const digest = createHash('sha256').update(source).digest('base64')
    assert.ok(headers.includes(tag + "-src 'sha256-" + digest + "';"))
    if (tag === 'script') assert.doesNotThrow(() => new Function(source))
  }
})
