#!/usr/bin/env node

import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, extname, dirname, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { decodePng } from '../src/compiler/png.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'
import { listHeroPacks } from '../src/engine/hero-registry.mjs'
import {
  parseSpritersResourceUrl,
  parseAssetPageHtml,
  getSpritersRequestHeaders,
} from '../src/compiler/spriters-resource.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const PORT = Number(process.env.PORT || 4321)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
}

export function handleStudioRequest(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers?.host || 'localhost'}`)

  if (req.method === 'GET' && url.pathname === '/api/packs') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ packs: listHeroPacks() }))
    return
  }

  if (req.method === 'GET' && url.pathname === '/api/heroes') {
    const rosterPath = join(ROOT, 'src', 'data', 'hero-roster.json')
    if (existsSync(rosterPath)) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(readFileSync(rosterPath))
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify([]))
    }
    return
  }

  if (req.method === 'GET' && url.pathname === '/api/catalog') {
    const catalogPath = join(ROOT, 'src', 'data', 'spriters-catalog.json')
    if (existsSync(catalogPath)) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(readFileSync(catalogPath))
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify([]))
    }
    return
  }

  if (req.method === 'GET' && url.pathname === '/api/event-map') {
    const configPath = join(homedir(), '.claude', 'claude_hero_events.json')
    if (existsSync(configPath)) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(readFileSync(configPath))
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({}))
    }
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/save-event-map') {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      try {
        const payload = JSON.parse(body)
        const claudeDir = join(homedir(), '.claude')
        mkdirSync(claudeDir, { recursive: true })
        const configPath = join(claudeDir, 'claude_hero_events.json')
        writeFileSync(configPath, JSON.stringify(payload, null, 2))

        const statePath = join(claudeDir, '.claude_heroes_state.json')
        if (existsSync(statePath)) {
          try {
            const st = JSON.parse(readFileSync(statePath, 'utf8'))
            st.eventMap = payload.eventMap || payload
            if (payload.baseHeroId) {
              st.baseHeroId = payload.baseHeroId
              st.heroId = payload.baseHeroId
            }
            writeFileSync(statePath, JSON.stringify(st, null, 2))
          } catch {}
        }

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true, configPath }))
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: err.message }))
      }
    })
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/spriters-fetch') {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body)
        const targetUrl = payload.url
        const parsed = parseSpritersResourceUrl(targetUrl)
        if (!parsed) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Invalid Spriters Resource URL' }))
          return
        }

        let metadata = null
        let dlUrl = null

        if (parsed.type === 'media_direct') {
          dlUrl = parsed.canonicalUrl
          metadata = {
            title: `Spriters Asset #${parsed.assetId}`,
            game: 'Spriters Resource',
            system: 'Custom',
            slug: `spriters-${parsed.assetId}`,
            downloadUrl: dlUrl,
          }
        } else {
          const pageRes = await fetch(parsed.canonicalUrl, { headers: getSpritersRequestHeaders() })
          if (!pageRes.ok) throw new Error(`HTTP ${pageRes.status} from Spriters Resource`)
          const html = await pageRes.text()
          metadata = parseAssetPageHtml(html, parsed.canonicalUrl)
          dlUrl = metadata.downloadUrl
        }

        if (!dlUrl) {
          throw new Error('Could not find image download link on asset page')
        }

        const imgRes = await fetch(dlUrl, { headers: getSpritersRequestHeaders() })
        if (!imgRes.ok) throw new Error(`HTTP ${imgRes.status} downloading sheet image`)
        const arr = await imgRes.arrayBuffer()
        const buf = Buffer.from(arr)

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
          ok: true,
          metadata,
          pngBase64: buf.toString('base64'),
        }))
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: err.message }))
      }
    })
    return
  }

  if (req.method === 'POST' && url.pathname === '/api/install-pack') {
    let body = ''
    req.on('data', chunk => {
      body += chunk
    })
    req.on('end', () => {
      try {
        const payload = JSON.parse(body)
        const id = String(payload.id || 'custom-hero')
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
        const name = String(payload.name || id)
        const pngBuf = Buffer.from(payload.pngBase64, 'base64')
        const decoded = decodePng(pngBuf)
        const outDir = join(homedir(), '.claude-heroes', 'packs', id)

        const manifest = compileSheetToHeroPack({
          id,
          name,
          sheetWidth: decoded.width,
          sheetHeight: decoded.height,
          sheetRgba: decoded.data,
          outputDir: outDir,
          stateMap: payload.stateMap || null,
          slicerOptions: payload.slicerOptions || {},
        })

        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true, outDir, manifest }))
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: err.message }))
      }
    })
    return
  }

  let relPath = url.pathname === '/' || url.pathname === '/studio' || url.pathname === '/studio/'
    ? '/studio/index.html'
    : url.pathname
  const safePath = resolve(ROOT, '.' + relPath)
  if (!safePath.startsWith(ROOT) || !existsSync(safePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    res.end('Not Found')
    return
  }

  const ext = extname(safePath)
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
  res.end(readFileSync(safePath))
}

export function createStudioServer() {
  return createServer(handleStudioRequest)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createStudioServer()
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`🦸 Sprite Sheet Studio running at http://localhost:${PORT}`)
  })
}
