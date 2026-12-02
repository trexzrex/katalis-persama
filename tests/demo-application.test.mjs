import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('./') && !specifier.endsWith('.ts')) return next(`${specifier}.ts`, context)
    return next(specifier, context)
  },
})

const token = 'a'.repeat(64)
const env = {
  NODE_ENV: 'production',
  KATALIS_DEMO: '1',
  KATALIS_DEMO_TOKEN: token,
  KATALIS_DEMO_ENDPOINT: 'https://persama.my.id/api/katalis/demo',
  KATALIS_DEMO_REVIEWER: 'demo-peninjau-rahasia',
}

test('demo stays disabled unless the flag and a shaped token are present', async () => {
  const { demoConfig } = await import('../lib/demo-application.ts')
  assert.equal(demoConfig(env)?.endpoint, env.KATALIS_DEMO_ENDPOINT)
  for (const override of [
    { KATALIS_DEMO: '' }, { KATALIS_DEMO: '0' }, { KATALIS_DEMO_TOKEN: '' },
    { KATALIS_DEMO_TOKEN: 'a'.repeat(63) }, { KATALIS_DEMO_TOKEN: 'g'.repeat(64) },
    { KATALIS_DEMO_ENDPOINT: 'http://persama.my.id/api/katalis/demo' },
  ]) {
    assert.equal(demoConfig({ ...env, ...override }), null)
  }
  assert.equal(demoConfig({ ...env, NODE_ENV: 'development', KATALIS_DEMO_ENDPOINT: 'http://127.0.0.1:3117/api/katalis/demo' })?.endpoint,
    'http://127.0.0.1:3117/api/katalis/demo')
})

test('demo forms only accept same-origin posts', async () => {
  const { demoOriginAllowed } = await import('../lib/demo-application.ts')
  assert.equal(demoOriginAllowed('https://katalis-persama.vercel.app', 'katalis-persama.vercel.app'), true)
  assert.equal(demoOriginAllowed('https://evil.example', 'katalis-persama.vercel.app'), false)
  assert.equal(demoOriginAllowed('http://127.0.0.1:3100', '127.0.0.1:3100'), true)
  assert.equal(demoOriginAllowed('http://192.168.100.8:3100', '192.168.100.8:3100'), false)
  assert.equal(demoOriginAllowed(null, 'katalis-persama.vercel.app'), false)
})

test('demo identifiers are constrained to the fictional set', async () => {
  const { isDemoGroup, isDemoSession } = await import('../lib/demo-application.ts')
  assert.equal(isDemoGroup('demo-a'), true)
  assert.equal(isDemoGroup('demo-d'), false)
  assert.equal(isDemoSession('f'.repeat(64)), true)
  assert.equal(isDemoSession('f'.repeat(63)), false)
})

test('reviewer password and panel cookie are checked against the configured secret', async () => {
  const { reviewAllowed, reviewPassword, reviewToken } = await import('../lib/demo-application.ts')
  assert.equal(reviewPassword('demo-peninjau-rahasia', env), true)
  assert.equal(reviewPassword('salah', env), false)
  assert.equal(reviewPassword('demo-peninjau-rahasia', { ...env, KATALIS_DEMO_REVIEWER: '' }), false)
  const value = reviewToken(env)
  assert.ok(value)
  assert.equal(reviewAllowed(value, env), true)
  assert.equal(reviewAllowed('0'.repeat(value.length), env), false)
})
