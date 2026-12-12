import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { apply } from './index.mjs'

function makeContext() {
  const active = new Map()
  const disposals = []
  let commands = []
  const ctx = {
    tools: {
      register(tool) {
        active.set(tool.name, tool)
        return () => {
          active.delete(tool.name)
          disposals.push(tool.name)
        }
      },
    },
    inject(services, callback) {
      if (services.includes('commands') && !services.includes('systemPrompt') && !services.includes('webServer')) {
        callback({
          commands: {
            register(definition) { commands.push(definition) },
          },
        })
      }
    },
  }
  return { ctx, active, disposals, getCommands: () => commands }
}

test('插件注册 /kb-refresh；执行后注销并重注册 7 个工具', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-kb-refresh-'))
  const { ctx, active, disposals, getCommands } = makeContext()
  apply(ctx, { home, widget: false })
  try {
    assert.equal(active.size, 7)
    const commands = getCommands()
    assert.equal(commands.length, 1)
    assert.equal(commands[0].name, 'kb-refresh')
    const result = await commands[0].handler({})
    assert.equal(result.kind, 'success')
    assert.equal(disposals.length, 7)
    assert.equal(active.size, 7)
  } finally {
    try { fs.rmSync(home, { recursive: true, force: true }) } catch { /* ignore */ }
  }
})
