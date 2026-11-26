import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { encodePng, upscaleNearest } from './png.mjs'
import {
  removeBackground,
  detectSpriteIslands,
  clusterIntoStrips,
  extractNormalizedFrame,
  autoAssignCanonicalStates,
  rgbToHex,
} from './slicer.mjs'

/**
 * Converts an RGBA frame (W x H) into a compact Run-Length Encoded crisp pixel SVG string
 * for Claude Code Desktop (`Svg` surface component) and Web Studio previews!
 */
export function frameToCrispSvg(width, height, rgbaData) {
  const rects = []
  for (let y = 0; y < height; y++) {
    let x = 0
    while (x < width) {
      const idx = (y * width + x) * 4
      const a = rgbaData[idx + 3]
      if (a < 16) {
        x++
        continue
      }
      const hex = rgbToHex(rgbaData[idx], rgbaData[idx + 1], rgbaData[idx + 2])
      let run = 1
      while (x + run < width) {
        const nIdx = (y * width + (x + run)) * 4
        if (
          rgbaData[nIdx + 3] >= 16 &&
          rgbaData[nIdx] === rgbaData[idx] &&
          rgbaData[nIdx + 1] === rgbaData[idx + 1] &&
          rgbaData[nIdx + 2] === rgbaData[idx + 2]
        ) {
          run++
        } else {
          break
        }
      }
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${hex}"/>`)
      x += run
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects.join('')}</svg>`
}

/**
 * Converts an RGBA frame (W x H) into Unicode Half-Block (`▀` / `▄` / `█`) RLE spans!
 * Each character row encodes 2 vertical pixel rows with 24-bit foreground + background hex colors.
 * Works both inside Claude Code `Box`/`Text` UI elements AND raw ANSI terminals!
 */
export function frameToHalfBlockRows(width, height, rgbaData) {
  const rows = []
  for (let y = 0; y < height; y += 2) {
    const rawCells = []
    for (let x = 0; x < width; x++) {
      const topIdx = (y * width + x) * 4
      const topSolid = rgbaData[topIdx + 3] >= 64
      const topHex = topSolid
        ? rgbToHex(rgbaData[topIdx], rgbaData[topIdx + 1], rgbaData[topIdx + 2])
        : null

      let botSolid = false
      let botHex = null
      if (y + 1 < height) {
        const botIdx = ((y + 1) * width + x) * 4
        botSolid = rgbaData[botIdx + 3] >= 64
        if (botSolid) {
          botHex = rgbToHex(rgbaData[botIdx], rgbaData[botIdx + 1], rgbaData[botIdx + 2])
        }
      }

      if (!topSolid && !botSolid) {
        rawCells.push({ ch: ' ', fg: null, bg: null })
      } else if (topSolid && !botSolid) {
        rawCells.push({ ch: '▀', fg: topHex, bg: null })
      } else if (!topSolid && botSolid) {
        rawCells.push({ ch: '▄', fg: botHex, bg: null })
      } else if (topHex === botHex) {
        rawCells.push({ ch: '█', fg: topHex, bg: null })
      } else {
        rawCells.push({ ch: '▀', fg: topHex, bg: botHex })
      }
    }

    // Trim trailing completely empty columns? Keep fixed width so multi-hero composition aligns cleanly,
    // but run-length encode consecutive identical style cells!
    const spans = []
    for (const cell of rawCells) {
      const prev = spans[spans.length - 1]
      if (prev && prev.fg === cell.fg && prev.bg === cell.bg && (prev.ch === cell.ch || (cell.ch === ' ' && prev.ch === ' '))) {
        prev.text += cell.ch
      } else {
        spans.push({ text: cell.ch, fg: cell.fg, bg: cell.bg })
      }
    }
    rows.push(spans)
  }
  return rows
}

/**
 * Compiles a decoded sprite sheet into a complete `.hero` character pack on disk!
 */
export function compileSheetToHeroPack({
  id,
  name,
  themeColor = '#ef4444',
  tagline = 'Pixel Hero Companion',
  sheetWidth,
  sheetHeight,
  sheetRgba,
  outputDir,
  stateMap = null,
  canvasSize = null,
  pngScale = 3,
  slicerOptions = {},
}) {
  const { data: cleanRgba, detectedBgHex } = removeBackground(
    sheetWidth,
    sheetHeight,
    sheetRgba,
    slicerOptions
  )

  const islands = detectSpriteIslands(sheetWidth, sheetHeight, cleanRgba, slicerOptions)
  if (islands.length === 0) {
    throw new Error(`No character sprites detected on sheet for "${id}"`)
  }

  const strips = clusterIntoStrips(islands, slicerOptions)
  const resolvedStates = stateMap || autoAssignCanonicalStates(strips)

  // Auto-calculate tight uniform canvas size from the core character poses (capped cleanly for terminal bands)
  const maxW = Math.max(...islands.map(b => b.w))
  const maxH = Math.max(...islands.map(b => b.h))
  const canvasW = canvasSize?.width ?? Math.min(64, Math.max(16, Math.ceil((maxW + 2) / 2) * 2))
  const canvasH = canvasSize?.height ?? Math.min(48, Math.max(16, Math.ceil((maxH + 2) / 2) * 2))

  const framesDir = join(outputDir, 'frames')
  mkdirSync(framesDir, { recursive: true })

  const stripById = new Map(strips.map(s => [s.stripId, s]))
  const statesManifest = {}

  const STATE_FPS = {
    idle: 3,
    walk: 6,
    morph: 8,
    think: 4,
    work: 8,
    finisher: 10,
    guard: 4,
    ko: 4,
  }

  for (const [stateName, stripId] of Object.entries(resolvedStates)) {
    const strip = stripById.get(stripId) || strips[0]
    const stateFrames = []

    for (let fIdx = 0; fIdx < strip.frames.length; fIdx++) {
      const box = strip.frames[fIdx]
      const rightRgba = extractNormalizedFrame(sheetWidth, cleanRgba, box, canvasW, canvasH)
      const leftRgba = extractNormalizedFrame(sheetWidth, cleanRgba, box, canvasW, canvasH, {
        flipX: true,
      })

      const rightPngRel = `frames/${stateName}_${fIdx}_r.png`
      const leftPngRel = `frames/${stateName}_${fIdx}_l.png`

      const upRight = upscaleNearest(canvasW, canvasH, rightRgba, pngScale)
      const upLeft = upscaleNearest(canvasW, canvasH, leftRgba, pngScale)

      writeFileSync(join(outputDir, rightPngRel), encodePng(upRight.width, upRight.height, upRight.data))
      writeFileSync(join(outputDir, leftPngRel), encodePng(upLeft.width, upLeft.height, upLeft.data))

      stateFrames.push({
        index: fIdx,
        sourceBox: box,
        pngRight: rightPngRel,
        pngLeft: leftPngRel,
        svgRight: frameToCrispSvg(canvasW, canvasH, rightRgba),
        svgLeft: frameToCrispSvg(canvasW, canvasH, leftRgba),
        halfBlocksRight: frameToHalfBlockRows(canvasW, canvasH, rightRgba),
        halfBlocksLeft: frameToHalfBlockRows(canvasW, canvasH, leftRgba),
      })
    }

    statesManifest[stateName] = {
      fps: STATE_FPS[stateName] ?? 5,
      loop: !['morph', 'finisher'].includes(stateName),
      frameCount: stateFrames.length,
      frames: stateFrames,
    }
  }

  const manifest = {
    formatVersion: 1,
    id,
    name,
    tagline,
    themeColor,
    canvasWidth: canvasW,
    canvasHeight: canvasH,
    pngScale,
    detectedBgHex,
    totalIslandsDetected: islands.length,
    totalStripsDetected: strips.length,
    states: statesManifest,
  }

  writeFileSync(join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
  return manifest
}
