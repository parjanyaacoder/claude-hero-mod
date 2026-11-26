import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { decodePng, encodePng, upscaleNearest } from '../src/compiler/png.mjs'
import {
  removeBackground,
  detectSpriteIslands,
  clusterIntoStrips,
  extractNormalizedFrame,
} from '../src/compiler/slicer.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function solidSheet(w, h, rgb) {
  const d = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    d.set([...rgb, 255], i * 4)
  }
  return d
}

function paintRect(data, sheetW, x, y, w, h, colors) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const c = colors[(dx + dy) % colors.length]
      data.set([...c, 255], ((y + dy) * sheetW + (x + dx)) * 4)
    }
  }
}

test('PNG encode/decode round-trips RGBA exactly', () => {
  const w = 5, h = 3
  const data = new Uint8Array(w * h * 4).map((_, i) => (i * 37) % 256)
  const out = decodePng(encodePng(w, h, data))
  assert.equal(out.width, w)
  assert.equal(out.height, h)
  assert.deepEqual([...out.data], [...data])
})

test('upscaleNearest doubles dimensions and keeps pixels crisp', () => {
  const data = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255])
  const up = upscaleNearest(2, 1, data, 2)
  assert.equal(up.width, 4)
  assert.equal(up.height, 2)
  assert.deepEqual([...up.data.slice(0, 8)], [255, 0, 0, 255, 255, 0, 0, 255])
})

test('removeBackground keys out magenta border color', () => {
  const w = 20, h = 20
  const data = solidSheet(w, h, [255, 0, 255])
  paintRect(data, w, 6, 6, 8, 8, [[200, 30, 30], [20, 20, 20], [240, 240, 240]])
  const { data: clean, detectedBgHex } = removeBackground(w, h, data)
  assert.deepEqual(detectedBgHex, ['#ff00ff'])
  assert.equal(clean[3], 0, 'corner should be transparent')
  assert.equal(clean[(8 * w + 8) * 4 + 3], 255, 'sprite pixel should stay opaque')
})

test('island detection ignores swatches/banners and clusters frames into strips', () => {
  const w = 120, h = 80
  const data = solidSheet(w, h, [0, 255, 0])
  const sprite = [[200, 30, 30], [20, 20, 20], [240, 240, 240]]
  // Banner (wide/short) — must be filtered
  paintRect(data, w, 4, 2, 100, 5, [[30, 41, 59], [255, 255, 255]])
  // Single-color swatch — must be filtered
  paintRect(data, w, 108, 12, 6, 6, [[10, 10, 200]])
  // Row 1: 3 frames, different widths, shared foot baseline y=40
  paintRect(data, w, 10, 24, 12, 16, sprite)
  paintRect(data, w, 30, 26, 14, 14, sprite)
  paintRect(data, w, 52, 22, 20, 18, sprite)
  // Row 2: 2 frames baseline y=70
  paintRect(data, w, 10, 56, 12, 14, sprite)
  paintRect(data, w, 30, 56, 12, 14, sprite)

  const { data: clean } = removeBackground(w, h, data)
  const islands = detectSpriteIslands(w, h, clean)
  assert.equal(islands.length, 5)
  const strips = clusterIntoStrips(islands)
  assert.equal(strips.length, 2)
  assert.equal(strips[0].frameCount, 3)
  assert.equal(strips[1].frameCount, 2)
})

test('extractNormalizedFrame anchors feet at bottom-center and flips', () => {
  const sheetW = 4
  const sheet = new Uint8Array(4 * 4 * 4)
  sheet.set([255, 0, 0, 255], 0) // pixel (0,0) red
  sheet.set([0, 0, 255, 255], 4) // pixel (1,0) blue
  const box = { x: 0, y: 0, w: 2, h: 1 }
  const out = extractNormalizedFrame(sheetW, sheet, box, 6, 4, { bottomPad: 0 })
  const rowStart = 3 * 6 * 4 // bottom row
  assert.deepEqual([...out.slice(rowStart + 2 * 4, rowStart + 3 * 4)], [255, 0, 0, 255])
  const flipped = extractNormalizedFrame(sheetW, sheet, box, 6, 4, { bottomPad: 0, flipX: true })
  assert.deepEqual([...flipped.slice(rowStart + 2 * 4, rowStart + 3 * 4)], [0, 0, 255, 255])
})

test('starter sheet compiles into a complete 8-state hero pack', () => {
  const sheetPath = join(ROOT, 'examples', 'sheets', 'crimson-ranger-sheet.png')
  const decoded = decodePng(readFileSync(sheetPath))
  const outDir = mkdtempSync(join(tmpdir(), 'hero-pack-'))
  const manifest = compileSheetToHeroPack({
    id: 'test-hero',
    name: 'Test Hero',
    sheetWidth: decoded.width,
    sheetHeight: decoded.height,
    sheetRgba: decoded.data,
    outputDir: outDir,
  })
  assert.equal(manifest.totalStripsDetected, 6)
  for (const st of ['idle', 'walk', 'morph', 'think', 'work', 'finisher', 'guard', 'ko']) {
    assert.ok(manifest.states[st]?.frameCount > 0, `state ${st} should have frames`)
    const f = manifest.states[st].frames[0]
    assert.ok(existsSync(join(outDir, f.pngRight)))
    assert.ok(f.svgRight.startsWith('<svg'))
    assert.ok(Array.isArray(f.halfBlocksRight) && f.halfBlocksRight.length > 0)
  }
})
