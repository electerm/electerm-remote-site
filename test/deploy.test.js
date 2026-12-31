import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const script = readFileSync('src/static/scripts/deploy.sh', 'utf8')

// Exercise the piped script with a real shell and tar, without network or Docker access.
function fixture (t) {
  const home = mkdtempSync(join(tmpdir(), 'electerm install-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const dir = join(home, 'electerm-remote-server')
  const stub = (name, body) => writeFileSync(join(home, name), '#!/bin/sh\nset -eu\n' + body, { mode: 0o755 })
  stub('curl', `
    case "$*" in
      *'--noproxy * '*http://127.0.0.1:8787/healthz) test -z "$OFFLINE" ;;
      *https://codeload.github.com/electerm/electerm-remote-server/tar.gz/*)
        test -z "$FAIL_DOWNLOAD" || exit 22
        src=electerm-remote-server-$(basename "$2")
        mkdir "$src"
        touch "$src/compose.yaml"
        tar -czf "$4" "$src" ;;
      *) exit 1 ;;
    esac
  `)
  stub('docker', `
    case "$*" in
      'compose version'|info) exit 0 ;;
      'compose ps '*) echo "$EXISTING" ;;
      'inspect '*) echo "$OTHER_CONFIG" ;;
      'compose up --build -d') test -f compose.yaml && touch started ;;
      'compose logs '*) echo 'broker-1 | Server public key fingerprint SHA256:example' ;;
      'compose port broker 8443') echo '0.0.0.0:9443' ;;
      *) exit 1 ;;
    esac
  `)
  stub('sleep', 'exit 0')
  const run = (overrides = {}) => spawnSync('sh', [], {
    cwd: home,
    input: script,
    timeout: 10000,
    encoding: 'utf8',
    env: {
      HOME: home, PATH: home + ':' + process.env.PATH,
      FAIL_DOWNLOAD: '', OFFLINE: '', EXISTING: '', OTHER_CONFIG: '', ...overrides
    }
  })
  return { home, dir, run }
}

test('deployment reports the mapped port and fingerprint and preserves settings on rerun', t => {
  const { dir, run } = fixture(t)
  const first = run()
  assert.equal(first.status, 0, first.stderr)
  assert.ok(existsSync(join(dir, 'started')))
  assert.match(first.stdout, /<server-ip>:9443/)
  assert.match(first.stdout, /SHA256:example/)
  writeFileSync(join(dir, '.env'), 'TLS_PORT=9443')
  const again = run({ FAIL_DOWNLOAD: 'yes', EXISTING: 'broker1', OTHER_CONFIG: join(dir, 'compose.yaml') })
  assert.equal(again.status, 0, again.stderr)
  assert.equal(readFileSync(join(dir, '.env'), 'utf8'), 'TLS_PORT=9443')
})

test('an interrupted download leaves no partial installation', t => {
  const { home, dir, run } = fixture(t)
  assert.equal(run({ FAIL_DOWNLOAD: 'yes' }).status, 22)
  assert.ok(!existsSync(dir))
  assert.ok(!readdirSync(home).some(name => name.startsWith('.electerm-remote.')))
})

test('deployment leaves existing directories and other Compose projects alone', t => {
  const { dir, run } = fixture(t)
  mkdirSync(dir)
  assert.equal(run().status, 1)
  assert.deepEqual(readdirSync(dir), [])
  rmSync(dir, { recursive: true })
  const result = run({ EXISTING: 'broker1', OTHER_CONFIG: '/other/compose.proxy.yaml' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /compose.proxy.yaml/)
  assert.ok(!existsSync(join(dir, 'started')))
})

test('a logged fingerprint alone is insufficient when the broker stays offline', t => {
  const { run } = fixture(t)
  const result = run({ OFFLINE: 'yes' })
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /Broker not ready/)
  assert.doesNotMatch(result.stdout, /SHA256:/)
})
