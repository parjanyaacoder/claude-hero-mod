/**
 * Rethought 4-Stage Sprite Sheet Slicer & Normalizer
 * Pure JS (zero Node-specific APIs) so the exact same code runs in CLI and Browser Studio!
 */

function colorKey(r, g, b) {
  return (r << 16) | (g << 8) | b
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

export function hexToRgb(hex) {
  const clean = hex.replace(/^#/, '')
  const n = parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
  )
}

/**
 * Stage 1: Detect sheet background color(s) from perimeter + corners and clear to alpha=0.
 * Also strips secondary solid "frame boxes" common on Spriters Resource custom sheets.
 */
export function removeBackground(width, height, rgbaInput, options = {}) {
  const tolerance = options.tolerance ?? 12
  const data = new Uint8Array(rgbaInput)

  // Check if image already has substantial transparency (>15% transparent pixels)
  let transparentCount = 0
  const totalPixels = width * height
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 16) transparentCount++
  }

  const explicitBgColors = (options.bgColors || []).map(c =>
    typeof c === 'string' ? hexToRgb(c) : c
  )

  // Sample border perimeter to find dominant background color(s)
  const borderHist = new Map()
  const addSample = (x, y) => {
    const idx = (y * width + x) * 4
    if (data[idx + 3] < 16) return
    const k = colorKey(data[idx], data[idx + 1], data[idx + 2])
    borderHist.set(k, (borderHist.get(k) || 0) + 1)
  }

  for (let x = 0; x < width; x++) {
    addSample(x, 0)
    addSample(x, height - 1)
  }
  for (let y = 1; y < height - 1; y++) {
    addSample(0, y)
    addSample(width - 1, y)
  }

  const detectedKeyColors = [...explicitBgColors]
  if (transparentCount < totalPixels * 0.2 || explicitBgColors.length > 0) {
    const sorted = [...borderHist.entries()].sort((a, b) => b[1] - a[1])
    const borderTotal = 2 * width + 2 * Math.max(0, height - 2)
    for (const [k, count] of sorted.slice(0, 2)) {
      if (count >= borderTotal * 0.15) {
        detectedKeyColors.push([(k >> 16) & 255, (k >> 8) & 255, k & 255])
      }
    }
  }

  // Strip global key colors across the sheet
  if (detectedKeyColors.length > 0) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      for (const [kr, kg, kb] of detectedKeyColors) {
        if (colorDist(r, g, b, kr, kg, kb) <= tolerance) {
          data[i + 3] = 0
          break
        }
      }
    }
  }

  return {
    data,
    detectedBgHex: detectedKeyColors.map(([r, g, b]) => rgbToHex(r, g, b)),
  }
}

/**
 * Stage 2: 2D Connected-Component Labeling (CCL) with morphological dilation
 * and automatic filtering of Spriters Resource palette swatches & text headers.
 */
export function detectSpriteIslands(width, height, rgbaData, options = {}) {
  const dilation = options.dilation ?? 2
  const minWidth = options.minWidth ?? 6
  const minHeight = options.minHeight ?? 6
  const minSolidPixels = options.minSolidPixels ?? 16
  const maxBannerAspect = options.maxBannerAspect ?? 4.5
  const stripSubBoxes = options.stripSubBoxes ?? true

  const alphaMask = new Uint8Array(width * height)
  for (let p = 0; p < width * height; p++) {
    if (rgbaData[p * 4 + 3] > 16) alphaMask[p] = 1
  }

  // Pre-pass on undilated mask: strip 1-color solid swatch squares (e.g. 4x4..12x12 palette grids)
  // before dilation can fuse adjacent swatches into a multi-color block!
  const preVisited = new Uint8Array(width * height)
  const preQueue = new Int32Array(width * height)
  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      const sIdx = sy * width + sx
      if (!alphaMask[sIdx] || preVisited[sIdx]) continue
      let h = 0
      let t = 0
      preQueue[t++] = sIdx
      preVisited[sIdx] = 1
      let x0 = width, y0 = height, x1 = -1, y1 = -1
      const cols = new Set()
      while (h < t) {
        const c = preQueue[h++]
        const cy = Math.floor(c / width)
        const cx = c - cy * width
        if (cx < x0) x0 = cx
        if (cx > x1) x1 = cx
        if (cy < y0) y0 = cy
        if (cy > y1) y1 = cy
        if (cols.size <= 2) {
          const p4 = c * 4
          cols.add(colorKey(rgbaData[p4], rgbaData[p4 + 1], rgbaData[p4 + 2]))
        }
        if (cx > 0 && alphaMask[c - 1] && !preVisited[c - 1]) { preVisited[c - 1] = 1; preQueue[t++] = c - 1 }
        if (cx + 1 < width && alphaMask[c + 1] && !preVisited[c + 1]) { preVisited[c + 1] = 1; preQueue[t++] = c + 1 }
        if (cy > 0 && alphaMask[c - width] && !preVisited[c - width]) { preVisited[c - width] = 1; preQueue[t++] = c - width }
        if (cy + 1 < height && alphaMask[c + width] && !preVisited[c + width]) { preVisited[c + width] = 1; preQueue[t++] = c + width }
      }
      const bw = x1 - x0 + 1
      const bh = y1 - y0 + 1
      const isSwatchSquare = cols.size === 1 && bw >= 4 && bw <= 16 && bh >= 4 && bh <= 16 && t === bw * bh
      const isTopBanner = bh <= 12 && bw / bh >= maxBannerAspect
      if (isSwatchSquare || isTopBanner) {
        for (let i = 0; i < t; i++) alphaMask[preQueue[i]] = 0
      }
    }
  }

  // Dilate occupancy mask so detached pixels (sparks, floating visors, weapons) stay attached
  const dilated = new Uint8Array(width * height)
  if (dilation <= 0) {
    dilated.set(alphaMask)
  } else {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!alphaMask[y * width + x]) continue
        const y0 = Math.max(0, y - dilation)
        const y1 = Math.min(height - 1, y + dilation)
        const x0 = Math.max(0, x - dilation)
        const x1 = Math.min(width - 1, x + dilation)
        for (let dy = y0; dy <= y1; dy++) {
          const row = dy * width
          for (let dx = x0; dx <= x1; dx++) {
            dilated[row + dx] = 1
          }
        }
      }
    }
  }

  const visited = new Uint8Array(width * height)
  const queue = new Int32Array(width * height)
  const rawIslands = []

  for (let startY = 0; startY < height; startY++) {
    for (let startX = 0; startX < width; startX++) {
      const startIdx = startY * width + startX
      if (!dilated[startIdx] || visited[startIdx]) continue

      let head = 0
      let tail = 0
      queue[tail++] = startIdx
      visited[startIdx] = 1

      let minX = width
      let minY = height
      let maxX = -1
      let maxY = -1
      let solidPixels = 0
      const uniqueColors = new Set()

      while (head < tail) {
        const curr = queue[head++]
        const cy = Math.floor(curr / width)
        const cx = curr - cy * width

        if (alphaMask[curr]) {
          solidPixels++
          if (cx < minX) minX = cx
          if (cx > maxX) maxX = cx
          if (cy < minY) minY = cy
          if (cy > maxY) maxY = cy
          if (uniqueColors.size < 8) {
            const p4 = curr * 4
            uniqueColors.add(colorKey(rgbaData[p4], rgbaData[p4 + 1], rgbaData[p4 + 2]))
          }
        }

        // 4-connected on dilated mask (dilation already bridges diagonals)
        if (cx > 0 && dilated[curr - 1] && !visited[curr - 1]) {
          visited[curr - 1] = 1
          queue[tail++] = curr - 1
        }
        if (cx + 1 < width && dilated[curr + 1] && !visited[curr + 1]) {
          visited[curr + 1] = 1
          queue[tail++] = curr + 1
        }
        if (cy > 0 && dilated[curr - width] && !visited[curr - width]) {
          visited[curr - width] = 1
          queue[tail++] = curr - width
        }
        if (cy + 1 < height && dilated[curr + width] && !visited[curr + width]) {
          visited[curr + width] = 1
          queue[tail++] = curr + width
        }
      }

      if (solidPixels === 0) continue
      const w = maxX - minX + 1
      const h = maxY - minY + 1

      // If an island is actually a large colored section box containing multiple sprites inside it,
      // recursively peel its border color and re-detect inner islands!
      if (
        stripSubBoxes &&
        w > 64 &&
        h > 32 &&
        solidPixels > w * h * 0.85
      ) {
        const cornerIdx = (minY * width + minX) * 4
        const boxColor = [rgbaData[cornerIdx], rgbaData[cornerIdx + 1], rgbaData[cornerIdx + 2]]
        let perimeterMatches = 0
        let perimeterTotal = 0
        for (let bx = minX; bx <= maxX; bx++) {
          for (const by of [minY, maxY]) {
            perimeterTotal++
            const bi = (by * width + bx) * 4
            if (colorDist(rgbaData[bi], rgbaData[bi + 1], rgbaData[bi + 2], ...boxColor) <= 8) {
              perimeterMatches++
            }
          }
        }
        if (perimeterMatches > perimeterTotal * 0.8) {
          const subRgba = new Uint8Array(w * h * 4)
          for (let sy = 0; sy < h; sy++) {
            for (let sx = 0; sx < w; sx++) {
              const src = ((minY + sy) * width + (minX + sx)) * 4
              const dst = (sy * w + sx) * 4
              const match =
                colorDist(rgbaData[src], rgbaData[src + 1], rgbaData[src + 2], ...boxColor) <= 8
              subRgba[dst] = rgbaData[src]
              subRgba[dst + 1] = rgbaData[src + 1]
              subRgba[dst + 2] = rgbaData[src + 2]
              subRgba[dst + 3] = match ? 0 : rgbaData[src + 3]
            }
          }
          // Copy peeled pixels back to rgbaData so later frame extraction gets transparent bg!
          for (let sy = 0; sy < h; sy++) {
            for (let sx = 0; sx < w; sx++) {
              const dst = ((minY + sy) * width + (minX + sx)) * 4
              const src = (sy * w + sx) * 4
              rgbaData[dst + 3] = subRgba[src + 3]
            }
          }
          const inner = detectSpriteIslands(w, h, subRgba, { ...options, stripSubBoxes: false })
          for (const item of inner) {
            rawIslands.push({
              ...item,
              x: item.x + minX,
              y: item.y + minY,
            })
          }
          continue
        }
      }

      // Filter 1: Too small (sparks/dust/tiny font letters)
      if (w < minWidth || h < minHeight || solidPixels < minSolidPixels) continue
      // Filter 2: Palette swatch squares (1 or 2 flat solid colors)
      if (uniqueColors.size <= 2) continue
      // Filter 3: Artist credit banners / divider bars (wide and short)
      if (h <= 14 && w / h >= maxBannerAspect) continue
      if (w > width * 0.7 && h < 22) continue

      rawIslands.push({
        x: minX,
        y: minY,
        w,
        h,
        pixelCount: solidPixels,
        uniqueColors: uniqueColors.size,
      })
    }
  }

  return rawIslands
}

/**
 * Stage 3A: Cluster detected sprite islands into ordered horizontal animation strips.
 * Uses foot-baseline (`y + h`) + vertical overlap so tall weapon swings stay in their row!
 */
export function clusterIntoStrips(islands, options = {}) {
  if (islands.length === 0) return []
  const baselineTolerance = options.baselineTolerance ?? 16
  const splitGapMultiplier = options.splitGapMultiplier ?? 2.2

  const sortedByTop = [...islands].sort((a, b) => a.y + a.h - (b.y + b.h))
  const rows = []

  for (const box of sortedByTop) {
    const footY = box.y + box.h
    let bestRow = null
    let bestDist = Infinity

    for (const row of rows) {
      const dist = Math.abs(footY - row.avgFootY)
      const verticalOverlap =
        Math.min(box.y + box.h, row.maxBottom) - Math.max(box.y, row.minTop)
      if (dist <= baselineTolerance || verticalOverlap >= Math.min(box.h, row.avgHeight) * 0.45) {
        if (dist < bestDist) {
          bestDist = dist
          bestRow = row
        }
      }
    }

    if (bestRow) {
      bestRow.items.push(box)
      const n = bestRow.items.length
      bestRow.avgFootY =
        bestRow.items.reduce((acc, it) => acc + it.y + it.h, 0) / n
      bestRow.avgHeight =
        bestRow.items.reduce((acc, it) => acc + it.h, 0) / n
      bestRow.minTop = Math.min(bestRow.minTop, box.y)
      bestRow.maxBottom = Math.max(bestRow.maxBottom, box.y + box.h)
    } else {
      rows.push({
        items: [box],
        avgFootY: footY,
        avgHeight: box.h,
        minTop: box.y,
        maxBottom: box.y + box.h,
      })
    }
  }

  // Sort rows top-to-bottom, and split rows with huge horizontal gaps into sub-strips
  rows.sort((a, b) => a.minTop - b.minTop)
  const strips = []

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const items = rows[rIdx].items.sort((a, b) => a.x - b.x)
    const avgW = items.reduce((s, i) => s + i.w, 0) / items.length

    let current = [items[0]]
    for (let i = 1; i < items.length; i++) {
      const prev = items[i - 1]
      const curr = items[i]
      const gap = curr.x - (prev.x + prev.w)
      if (gap > Math.max(24, avgW * splitGapMultiplier)) {
        strips.push({ rowIndex: rIdx, frames: current })
        current = [curr]
      } else {
        current.push(curr)
      }
    }
    if (current.length > 0) {
      strips.push({ rowIndex: rIdx, frames: current })
    }
  }

  return strips.map((s, idx) => ({
    stripId: `strip_${idx}`,
    rowIndex: s.rowIndex,
    frameCount: s.frames.length,
    frames: s.frames,
  }))
}

/**
 * Stage 3B: Extract and normalize a frame onto a fixed canvas anchored at bottom-center (feet),
 * so animations never bounce vertically regardless of overhead weapons/effects.
 */
export function extractNormalizedFrame(
  sheetWidth,
  sheetRgba,
  box,
  canvasWidth,
  canvasHeight,
  options = {}
) {
  const bottomPad = options.bottomPad ?? 1
  const flipX = options.flipX ?? false
  const out = new Uint8Array(canvasWidth * canvasHeight * 4)

  // Center horizontally, plant feet at canvasHeight - bottomPad
  const destStartX = Math.floor((canvasWidth - box.w) / 2)
  const destStartY = canvasHeight - bottomPad - box.h

  for (let sy = 0; sy < box.h; sy++) {
    const dy = destStartY + sy
    if (dy < 0 || dy >= canvasHeight) continue

    for (let sx = 0; sx < box.w; sx++) {
      const mappedSx = flipX ? box.w - 1 - sx : sx
      const dx = destStartX + sx
      if (dx < 0 || dx >= canvasWidth) continue

      const srcIdx = ((box.y + sy) * sheetWidth + (box.x + mappedSx)) * 4
      const dstIdx = (dy * canvasWidth + dx) * 4
      out[dstIdx] = sheetRgba[srcIdx]
      out[dstIdx + 1] = sheetRgba[srcIdx + 1]
      out[dstIdx + 2] = sheetRgba[srcIdx + 2]
      out[dstIdx + 3] = sheetRgba[srcIdx + 3]
    }
  }

  return out
}

/**
 * Heuristic state mapper when importing a multi-strip sprite sheet without manual labels.
 * Maps strips intelligently to our 8 canonical Claude Code companion states!
 */
export function autoAssignCanonicalStates(strips) {
  const canonical = {
    idle: null,
    walk: null,
    morph: null,
    think: null,
    work: null,
    finisher: null,
    guard: null,
    ko: null,
  }
  if (strips.length === 0) return canonical

  // Idle: usually first short strip (1-4 frames) on top rows
  const idleCandidate =
    strips.find(s => s.frameCount >= 1 && s.frameCount <= 4) || strips[0]
  canonical.idle = idleCandidate.stripId

  // Walk: best 3-8 frame uniform-width strip
  const walkCandidate =
    strips.find(
      s => s.stripId !== canonical.idle && s.frameCount >= 3 && s.frameCount <= 8
    ) ||
    strips.find(s => s.frameCount >= 2) ||
    strips[0]
  canonical.walk = walkCandidate.stripId

  const remaining = strips.filter(
    s => s.stripId !== canonical.idle && s.stripId !== canonical.walk
  )

  // Finisher: widest max-frame bounding box (beams/slashes!)
  const sortedByWidth = [...(remaining.length ? remaining : strips)].sort((a, b) => {
    const maxA = Math.max(...a.frames.map(f => f.w))
    const maxB = Math.max(...b.frames.map(f => f.w))
    return maxB - maxA
  })

  canonical.finisher = (sortedByWidth[0] || walkCandidate).stripId
  canonical.work = (remaining[0] || walkCandidate).stripId
  canonical.morph = (remaining[1] || sortedByWidth[0] || idleCandidate).stripId
  canonical.think = (remaining[2] || idleCandidate).stripId
  canonical.guard = (remaining[3] || idleCandidate).stripId
  canonical.ko = (remaining[remaining.length - 1] || idleCandidate).stripId

  return canonical
}
