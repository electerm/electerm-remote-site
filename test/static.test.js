import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { getWorkerDir } from '@cloudflare/build-output-utils'

test('static files follow the source tree across builds', t => {
  const root = mkdtempSync(join(tmpdir(), 'remote-site-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync('src', join(root, 'src'), { recursive: true })
  const source = join(root, 'src/static')
  const worker = getWorkerDir(root)
  const outputs = [join(root, 'public'), join(worker, 'assets')]
  const build = () => {
    execFileSync(process.execPath, [resolve('build.js')], { cwd: root, stdio: 'pipe' })
    const config = JSON.parse(readFileSync(join(worker, 'worker.config.json')))
    return config.triggers.map(trigger => trigger.pattern)
  }

  const bytes = Buffer.from([0, 128, 255])
  mkdirSync(join(source, 'downloads/nested'), { recursive: true })
  writeFileSync(join(source, 'downloads/nested/file.bin'), bytes)
  writeFileSync(join(source, 'downloads/readme.txt'), 'hello')
  writeFileSync(join(source, 'downloads/.env'), 'private')
  writeFileSync(join(source, 'robots.txt'), 'User-agent: *')
  writeFileSync(join(source, 'help.html'), '<p>Help</p>')
  const routes = build()
  assert.deepEqual(routes.filter(route => route.includes('/downloads/')), ['remote.electerm.org/downloads/*'])
  assert.ok(routes.includes('remote.electerm.org/robots.txt'))
  assert.ok(routes.includes('remote.electerm.org/help.html'))
  assert.ok(routes.includes('remote.electerm.org/help'))
  for (const dir of outputs) {
    assert.deepEqual(readFileSync(join(dir, 'downloads/nested/file.bin')), bytes)
    assert.equal(readFileSync(join(dir, 'downloads/readme.txt'), 'utf8'), 'hello')
    assert.equal(readFileSync(join(dir, 'robots.txt'), 'utf8'), 'User-agent: *')
    assert.ok(!existsSync(join(dir, 'downloads/.env')))
  }

  rmSync(join(source, 'downloads'), { recursive: true })
  assert.ok(!build().includes('remote.electerm.org/downloads/*'))
  for (const dir of outputs) assert.ok(!existsSync(join(dir, 'downloads')))

  mkdirSync(join(source, 'api'))
  assert.throws(build, /Reserved static path: api/)
})
