#!/usr/bin/env node

import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { join, extname, dirname, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { decodePng } from '../src/compiler/png.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'
import { listHeroPacks } from '../src/engine/hero-registry.mjs'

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

  let relPath = url.pathname === '/' ? '/studio/index.html' : url.pathname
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
