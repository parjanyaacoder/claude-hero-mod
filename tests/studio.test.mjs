import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { EventEmitter } from 'node:events'
import { handleStudioRequest } from '../scripts/serve-studio.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function mockHttp(method, path, body = null, headers = {}) {
  const req = new EventEmitter()
  req.method = method
  req.url = path
  req.headers = { host: 'localhost', ...headers }

  let statusCode = 200
  let resHeaders = {}
  let resBody = ''

  const resPromise = new Promise(resolve => {
    const res = {
      writeHead(code, h = {}) {
        statusCode = code
        resHeaders = { ...resHeaders, ...h }
      },
      setHeader(k, v) {
        resHeaders[k] = v
      },
      end(data) {
        if (data) {
          resBody += typeof data === 'string' ? data : data.toString('utf8')
        }
        resolve({
          statusCode,
          headers: resHeaders,
          body: resBody,
        })
      },
    }

    handleStudioRequest(req, res)

    if (body !== null) {
      process.nextTick(() => {
        req.emit('data', typeof body === 'string' ? body : JSON.stringify(body))
        req.emit('end')
      })
    } else {
      process.nextTick(() => {
        req.emit('end')
      })
    }
  })

  return resPromise
}

test('studio serves UI, modules, and installs a pack', async () => {
  try {
    // 1. Root HTML
    const page = await mockHttp('GET', '/')
    assert.equal(page.statusCode, 200)
    assert.ok(page.body.includes('Claude Hero Mod') || page.body.includes('Companion Portal'))
    assert.ok(page.body.includes('Son Goku'), 'Page should include Son Goku')
    assert.ok(page.body.includes('Doraemon'), 'Page should include Doraemon')
    assert.ok(page.body.includes('Tom Cat'), 'Page should include Tom Cat')
    assert.ok(page.body.includes('Jerry Mouse'), 'Page should include Jerry Mouse')
    assert.ok(page.body.includes('★ Featured Legends'), 'Page should have Featured Legends filter')
    assert.ok(!page.body.includes('<rect x="5" y="2" width="6" height="4" fill="${hero.color}">'), 'Should not use generic 6-rectangle dummy robot')

    // 2. Static module serving
    const mod = await mockHttp('GET', '/src/compiler/slicer.mjs')
    assert.equal(mod.statusCode, 200)
    assert.ok(mod.headers['Content-Type'].includes('javascript'))

    // 3. Path traversal security check
    const traversal = await mockHttp('GET', '/../../etc/passwd')
    assert.equal(traversal.statusCode, 404)

    // 4. API install pack
    const png = readFileSync(join(ROOT, 'examples', 'sheets', 'iron-vanguard-sheet.png'))
    const installRes = await mockHttp('POST', '/api/install-pack', {
      id: 'studio-test-hero',
      name: 'Studio Test',
      pngBase64: png.toString('base64'),
    })
    const json = JSON.parse(installRes.body)
    assert.equal(installRes.statusCode, 200, json.error)
    assert.ok(existsSync(join(json.outDir, 'manifest.json')))
    // 5. API save & get event map
    const saveRes = await mockHttp('POST', '/api/save-event-map', {
      baseHeroId: 'deka-red',
      eventMap: {
        file_edit: 'iron-vanguard',
        permission_request: 'lord-zedd',
        git_commit: 'tyrannosaurus-dinozord',
      },
    })
    assert.equal(saveRes.statusCode, 200)
    const getMapRes = await mockHttp('GET', '/api/event-map')
    assert.equal(getMapRes.statusCode, 200)
    const savedMap = JSON.parse(getMapRes.body)
    assert.equal(savedMap.baseHeroId, 'deka-red')
    assert.equal(savedMap.eventMap.permission_request, 'lord-zedd')
  } finally {
    rmSync(join(homedir(), '.claude-heroes', 'packs', 'studio-test-hero'), { recursive: true, force: true })
  }
})
