import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import http from 'node:http'
import { test } from 'node:test'

test('the retired market sends every visitor to Suede\'s music hub', async (t) => {
  const probe = http.createServer()
  probe.listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }
  delete env.NEXT_PUBLIC_SUPABASE_URL
  delete env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  delete env.SUPABASE_SERVICE_ROLE_KEY
  let logs = ''
  const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', String(port)], { env, stdio: ['ignore', 'pipe', 'pipe'] })
  app.stdout.on('data', (chunk) => { logs += chunk })
  app.stderr.on('data', (chunk) => { logs += chunk })
  t.after(async () => {
    if (app.exitCode === null) {
      const stopped = once(app, 'exit')
      app.kill('SIGTERM')
      await stopped
    }
  })
  for (let attempt = 0; !logs.includes('Ready in'); attempt++) {
    assert.ok(attempt < 1200 && app.exitCode === null, logs)
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  const get = (path, options = {}) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(60000), ...options })

  const MUSIC_HUB = 'https://suedeai.ai/music'

  await t.test('every path 308s to the music hub in one hop', async () => {
    const paths = [
      '/', '/ai-instructions', '/ai-instructions.html', '/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt',
      '/og-image.jpg', '/favicon.ico', '/listings', '/listings/old-item', '/login', '/dashboard', '/profile/old/settings',
      '/unrelated-missing-page',
    ]
    for (const path of paths) {
      const response = await get(path)
      assert.equal(response.status, 308, path)
      assert.equal(response.headers.get('location'), MUSIC_HUB, path)
    }
    for (const [path, method] of [['/api/listings', 'GET'], ['/api/listings', 'POST'], ['/api/orders/old', 'PATCH'], ['/api/mcp', 'POST']]) {
      const response = await get(path, { method })
      assert.equal(response.status, 308, `${method} ${path}`)
      assert.equal(response.headers.get('location'), MUSIC_HUB, `${method} ${path}`)
    }
  })
})
