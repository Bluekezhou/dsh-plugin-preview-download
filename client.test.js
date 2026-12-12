import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('./client.js', import.meta.url), 'utf8')
// Exercise the resource owner independently of React and the browser's download UI.
const helper = source.slice(source.indexOf('function downloadUrls('), source.indexOf('function Download('))
test('only consumed URLs expire, independently; failures and disposal release exactly once', () => {
  const timers = new Map(), released = []
  let next = 0
  const urls = vm.runInNewContext(helper + '\ndownloadUrls()', {
    URL: { createObjectURL: name => 'blob:' + name, revokeObjectURL: url => released.push(url) },
    setTimeout(f, ms) { assert.ok(ms > 0); timers.set(next, f); return next++ },
    clearTimeout(id) { timers.delete(id) },
  })
  const first = urls.create('first'); urls.consumed(first); urls.consumed(first)
  const manual = urls.create('manual')
  assert.equal(timers.size, 1); assert.deepEqual(released, [])
  timers.get(0)(); assert.deepEqual(released, [first]); assert.equal(timers.size, 0)
  urls.consumed(manual)
  const failed = urls.create('failed'); urls.release(failed)
  const pending = urls.create('pending')
  const late = timers.get(1)
  urls.dispose(); late(); urls.dispose()
  assert.equal(timers.size, 0); assert.deepEqual(released, [first, failed, manual, pending])
})
