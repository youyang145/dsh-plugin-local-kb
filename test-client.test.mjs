import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const file = path.join(here, 'client.js')
const code = fs.readFileSync(file, 'utf8')

test('client bundle: 注册 dsh-plugin-local-kb，apply 注入 widget 脚本，dispose 可移除', () => {
  let loaded = null
  const scripts = []
  const head = {
    appendChild(el) {
      scripts.push(el)
      el.onload?.()
    },
  }
  const document = {
    head,
    createElement(tag) {
      return {
        tag,
        dataset: {},
        remove() {
          const index = scripts.indexOf(this)
          if (index >= 0) scripts.splice(index, 1)
        },
      }
    },
  }
  const window = { __ModuleLoader__: { load: (entry) => { loaded = entry } } }
  vm.runInNewContext(code, { window, document, console })
  assert.equal(loaded.id, 'dsh-plugin-local-kb')
  const mod = loaded.factory(() => ({}))
  assert.equal(typeof mod.apply, 'function')
  assert.equal(typeof mod.dispose, 'function')
  mod.apply()
  mod.apply()
  assert.equal(scripts.length, 1)
  assert.equal(scripts[0].src, '/dsh-kb/widget.js')
  assert.equal(scripts[0].dataset.localKb, '1')
  mod.dispose()
  assert.equal(scripts.length, 0)
})
