import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { getWorkerDir } from '@cloudflare/build-output-utils'
import '../build.js'

const output = getWorkerDir(process.cwd())
const read = file => readFileSync(output + '/' + file, 'utf8')
const html = read('assets/index.html')
const headers = read('assets/_headers')

test('static folders share routes without intercepting the broker', () => {
  const worker = JSON.parse(read('worker.config.json'))
  assert.equal(worker.name, 'electerm-remote-site')
  const patterns = worker.triggers.map(trigger => trigger.pattern)
  assert.ok(patterns.includes('remote.electerm.org/'))
  assert.ok(patterns.includes('remote.electerm.org/scripts/*'))
  assert.ok(patterns.includes('remote.electerm.org/images/*'))
  for (const path of ['v1', 'api/status', 'healthz', 'admin', 'admin/data']) {
    const url = 'remote.electerm.org/' + path
    assert.ok(!patterns.some(p => p.endsWith('*') ? url.startsWith(p.slice(0, -1)) : url === p))
  }
  assert.equal(worker.domains, undefined)
  assert.equal(worker.workersDev, false)
  assert.equal(worker.previewUrls, false)
  assert.equal(worker.manifest, undefined)
})

test('the homepage needs no asset requests to the remote server', () => {
  assert.doesNotMatch(html, /<script src|rel="stylesheet"|data:image/)
  const icon = 'https://electerm.org/apple-touch-icon.png'
  assert.ok(html.includes('<link rel="icon" href="' + icon + '">'))
  assert.ok(html.includes('<img src="' + icon + '"'))
  assert.ok(headers.includes('img-src ' + icon + ' '))
  assert.match(html, /href="https:\/\/electerm.org\/zh-cn\/#downloads"/)
  assert.match(html, /https:\/\/remote-status.electerm.org\/api\/status/)
  const requests = html.match(/(?:fetch\(["']|href="|src=")[^'"]+/g)
  assert.ok(requests.every(url => !url.includes('/v1') && !url.includes('/admin') && !url.includes('/healthz')))
  assert.ok(!html.includes('new WebSocket'))
})

test('resource links point to their original sites in both locales', () => {
  const section = html.match(/<section class="links-section"[^]*?<\/section>/)[0]
  const urls = Array.from(section.matchAll(/href="([^"]+)"/g), match => match[1])
  assert.equal((section.match(/class="link-category"/g) || []).length, 3)
  assert.ok(urls.length >= 31)
  for (const url of urls) assert.equal(new URL(url).protocol, 'https:')
  assert.ok(urls.includes('https://electerm.org/videos/'))
  assert.ok(urls.includes('https://electerm.org/sponsor-electerm/'))
  for (const locale of ['zh-cn', 'en']) {
    const copy = JSON.parse(readFileSync('src/data/' + locale + '.json'))
    for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) {
      assert.ok(copy[key], locale + ': ' + key)
    }
    assert.equal(copy.guides.length, 3)
    for (const guide of copy.guides) assert.equal(guide.steps.length, 3)
  }
})

test('the Worker serves the tested installer unchanged as plain text', () => {
  assert.equal(read('assets/scripts/deploy.sh'), readFileSync('src/static/scripts/deploy.sh', 'utf8'))
  assert.ok(headers.includes('\n/*.sh\n  Content-Type: text/plain; charset=utf-8\n'))
})

test('the Self-hosted guide and README offer the same one-line installer', () => {
  const url = 'https://remote.electerm.org/scripts/deploy.sh'
  const command = 'curl -fsSL ' + url + ' | sh'
  assert.ok(html.includes('<div id="self-host" hidden>'))
  assert.ok(html.includes('href="' + url + '"'))
  assert.ok(html.includes('<code id="command">' + command + '</code>'))
  assert.ok(readFileSync('README.md', 'utf8').includes('\n' + command + '\n'))
  for (const locale of ['zh-cn', 'en']) {
    const copy = JSON.parse(readFileSync('src/data/' + locale + '.json'))
    assert.match(copy.deployRequirements, /Docker.*8443.*8787/)
    const [, host, viewer] = copy.guides[2].steps
    assert.ok(host.body.includes(':8443'))
    for (const step of [host, viewer]) assert.match(step.body, /fingerprint|指纹/)
    assert.ok(copy.copied && copy.copyManually)
  }
})

test('the production script and publisher match electerm.org', () => {
  const [, source] = html.match(/<script>([^]*?)<\/script>/)
  const digest = createHash('sha256').update(source).digest('base64')
  assert.ok(headers.includes("script-src 'sha256-" + digest + "' "))
  assert.ok(!headers.match(/script-src [^;]*'unsafe-/))
  assert.doesNotThrow(() => new Function(source))
  assert.ok(source.includes('G-LCY5SM7M8J'))
  assert.ok(source.includes('https://www.googletagmanager.com/gtag/js?id='))
  assert.ok(source.includes('https://media.ethicalads.io/media/client/ethicalads.min.js'))
  assert.equal((html.match(/data-ea-publisher="electermorg"/g) || []).length, 1)
  const scripts = headers.match(/script-src ([^;]+)/)[1]
  for (const origin of ['www.googletagmanager.com', 'media.ethicalads.io', 'server.ethicalads.io/api/v1/decision/']) {
    assert.ok(scripts.includes('https://' + origin))
  }
  const connect = headers.match(/connect-src ([^;]+)/)[1]
  assert.ok(connect.includes('https://remote-status.electerm.org'))
  assert.ok(connect.includes('https://*.google-analytics.com'))
})

test('both Internet guides describe password access and the free service links to its limits', () => {
  const limits = html.match(/<section id="free-limits"[^]*?<\/section>/)[0]
  assert.equal((limits.match(/<dd /g) || []).length, 4)
  assert.ok(limits.includes('href="https://remote-status.electerm.org/"'))
  assert.ok(limits.includes('Electerm-Remote#免费服务器限制'))
  for (const locale of ['zh-cn', 'en']) {
    const copy = JSON.parse(readFileSync('src/data/' + locale + '.json'))
    const [free, lan, custom] = copy.guides
    assert.ok(free.steps[0].body.includes('remote.electerm.org'))
    for (const guide of [free, custom]) {
      assert.match(guide.steps[2].body, /without a confirmation prompt|不会再弹窗确认|无需被控端再次确认/)
    }
    assert.match(lan.note, /includes the password|包含密码/)
    assert.equal(copy.limitsAnchor, locale === 'en' ? 'free-server-limits' : '免费服务器限制')
    assert.match(copy.durationValue, /^5 /)
    assert.match(copy.capacityValue, /\b10\b/)
    assert.match(copy.invitationsValue, /100.*10 /)
    assert.ok(copy.trafficValue.includes('100 GB'))
    assert.ok(copy.limitsNote.includes('00:00'))
  }
})
