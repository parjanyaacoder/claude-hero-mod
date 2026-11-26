#!/usr/bin/env node

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { encodePng, decodePng } from '../src/compiler/png.mjs'
import { hexToRgb } from '../src/compiler/slicer.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

/**
 * Draws ASCII pixel-art grids onto a synthetic Spriters-Resource-style sheet
 * (complete with neon chroma-key background, top title banner, and corner palette swatches)
 * to dogfood our full Sprite-Sheet Compiler end-to-end!
 */
function buildSheetFromAsciiStrips(palette, strips, bgHex = '#ff00ff') {
  const sheetW = 180
  const sheetH = 190
  const rgba = new Uint8Array(sheetW * sheetH * 4)
  const [br, bg, bb] = hexToRgb(bgHex)

  for (let i = 0; i < sheetW * sheetH; i++) {
    rgba[i * 4] = br
    rgba[i * 4 + 1] = bg
    rgba[i * 4 + 2] = bb
    rgba[i * 4 + 3] = 255
  }

  const putPx = (x, y, hex) => {
    if (x < 0 || x >= sheetW || y < 0 || y >= sheetH) return
    const [r, g, b] = hexToRgb(hex)
    const idx = (y * sheetW + x) * 4
    rgba[idx] = r
    rgba[idx + 1] = g
    rgba[idx + 2] = b
    rgba[idx + 3] = 255
  }

  // Draw a Spriters-Resource-style top header banner (should be auto-filtered as banner junk!)
  for (let y = 3; y < 9; y++) {
    for (let x = 6; x < 168; x++) {
      putPx(x, y, (x + y) % 5 === 0 ? '#ffffff' : '#1e293b')
    }
  }

  // Draw 1-color palette swatches in top-right corner (should be auto-filtered as swatches!)
  const swatchColors = Object.values(palette).filter(Boolean)
  swatchColors.forEach((hex, idx) => {
    const sx = 148 + (idx % 3) * 8
    const sy = 14 + Math.floor(idx / 3) * 8
    for (let dy = 0; dy < 6; dy++) {
      for (let dx = 0; dx < 6; dx++) {
        putPx(sx + dx, sy + dy, hex)
      }
    }
  })

  // Draw each animation strip row with aligned foot baselines
  let rowBaselineY = 38
  for (const strip of strips) {
    let cursorX = 10
    for (const grid of strip) {
      const h = grid.length
      const w = Math.max(...grid.map(r => r.length))
      const topY = rowBaselineY - h
      for (let gy = 0; gy < h; gy++) {
        const line = grid[gy]
        for (let gx = 0; gx < line.length; gx++) {
          const ch = line[gx]
          if (ch === '.' || ch === ' ') continue
          const col = palette[ch]
          if (col) putPx(cursorX + gx, topY + gy, col)
        }
      }
      cursorX += w + 10
    }
    rowBaselineY += 26
  }

  return { width: sheetW, height: sheetH, data: rgba }
}

// Chibi 14x16 / 22x18 pixel templates for Humanoid Heroes (Sentai / Armored Avenger)
function makeSentaiFrames(opts = {}) {
  const shield = opts.dragonShield
  const chestRow = shield ? '..GGGGGGGGGG..' : '..RRWWWWWWRR..'
  const chestRow2 = shield ? '...GGRWWWRGG..' : '...RRRWWWRRR..'

  const idle1 = [
    '....OOOOOO....',
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    '..ORSSSSSSRO..',
    '..ORSSSSSSRO..',
    '..ORWWWWWWRO..',
    '...OOOOOOOO...',
    '..OOOOOOOOOO..',
    chestRow,
    chestRow2,
    '..WWOOOOOOWW..',
    '...OORBBROO...',
    '...ORRRRRRO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const idle2 = [
    '..............',
    '....OOOOOO....',
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    '..ORSSSSSSRO..',
    '..ORWWWWWWRO..',
    '...OOOOOOOO...',
    '..OOOOOOOOOO..',
    chestRow,
    chestRow2,
    '..WWOOOOOOWW..',
    '...OORBBROO...',
    '...ORRRRRRO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const walk1 = [
    '....OOOOOO....',
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    '..ORSSSSSSRO..',
    '..ORWWWWWWRO..',
    '...OOOOOOOO...',
    '...OOOOOOOO...',
    chestRow,
    '...RRRWWWRRR..',
    '..WW.OOOO..WW.',
    '....ORBBRO....',
    '...ORR..RRO...',
    '..OWW....WWO..',
    '..OOO....OOO..',
  ]

  const walk2 = idle1.slice(2)

  const walk3 = [
    '....OOOOOO....',
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    '..ORSSSSSSRO..',
    '..ORWWWWWWRO..',
    '...OOOOOOOO...',
    '...OOOOOOOO...',
    chestRow,
    '...RRRWWWRRR..',
    '.WW..OOOO.WW..',
    '....ORBBRO....',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const morph1 = [
    '..Y...YY...Y..',
    '....OOOOOO....',
    '.Y.ORRRRRRO.Y.',
    '..ORSSSSSSRO..',
    '..ORWWWWWWRO..',
    '.Y.OOOOOOOO.Y.',
    '..YYOOOOOOYY..',
    '..YYYYYYYYYY..',
    '..YYWWWWWWYY..',
    '...OORBBROO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const morph2 = [
    '.C..YYYYYY..C.',
    '..Y.OOOOOO.Y..',
    '...OYYYYYYO...',
    '..OYSSSSSSYO..',
    '..OYWWWWWWYO..',
    '...OOOOOOOO...',
    '..CCOOOOOOCC..',
    chestRow,
    '..CCWWWWWWCC..',
    '...OORBBROO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const work1 = [
    '....OOOOOO........',
    '...ORRRRRRO...CC..',
    '..ORSSSSSSRO..CC..',
    '..ORWWWWWWRO.CCC..',
    '...OOOOOOOO..CC...',
    chestRow + '....',
    '...RRRWWWRRRWW....',
    '....ORBBRO........',
    '...ORR..RRO.......',
    '...OWW..WWO.......',
    '...OOO..OOO.......',
  ]

  const work2 = [
    '....OOOOOO........',
    '...ORRRRRRO.......',
    '..ORSSSSSSRO......',
    '..ORWWWWWWRO......',
    '...OOOOOOOO...CCC.',
    chestRow + 'CCC.',
    '...RRRWWWRRRWWCC..',
    '....ORBBRO........',
    '...ORR..RRO.......',
    '...OWW..WWO.......',
    '...OOO..OOO.......',
  ]

  // Wide beam finisher! (22px wide — tests variable bounding-box foot-anchor normalization!)
  const finisher1 = [
    '....OOOOOO............',
    '...ORRRRRRO...........',
    '..ORSSSSSSRO..........',
    '..ORWWWWWWRO..YYYYYY..',
    '...OOOOOOOO..YCCCCCCY.',
    chestRow + 'YCCCCCCY',
    '...RRRWWWRRRYCCCCCCY..',
    '....ORBBRO....YYYYYY..',
    '...ORR..RRO...........',
    '...OWW..WWO...........',
    '...OOO..OOO...........',
  ]

  const finisher2 = [
    '....OOOOOO............',
    '...ORRRRRRO...........',
    '..ORSSSSSSRO...YYYY...',
    '..ORWWWWWWRO.YYCCCCYY.',
    '...OOOOOOOO.YCCCCCCCCY',
    chestRow + 'CCCCCCCC',
    '...RRRWWWRRRYCCCCCCCCY',
    '....ORBBRO...YYCCCCYY.',
    '...ORR..RRO....YYYY...',
    '...OWW..WWO...........',
    '...OOO..OOO...........',
  ]

  const ko1 = [
    '..Y....Y....Y.',
    '...OOOOOOOO...',
    '..ORRRRRRRRO..',
    '..ORSXSSXSRO..',
    '...OOOOOOOO...',
    '..OORRRRRROO..',
    '..OWWRRRRWW...',
    '...OOOOOOOO...',
  ]

  const ko2 = [
    '....Y....Y....',
    '...OOOOOOOO...',
    '..ORRRRRRRRO..',
    '..ORXSSSSXRO..',
    '...OOOOOOOO...',
    '..OORRRRRROO..',
    '...WWRRRRWWO..',
    '...OOOOOOOO...',
  ]

  return [
    [idle1, idle2],
    [walk1, walk2, walk3, walk2],
    [morph1, morph2, idle1],
    [work1, work2, work1],
    [finisher1, finisher2],
    [ko1, ko2],
  ]
}

function makeVoltBeastFrames() {
  const idle1 = [
    '..OO......OO..',
    '..OYO....OYO..',
    '...OYOOOOYO...',
    '...OYYYYYYO...',
    '..OYYOYYOYYO..',
    '..OPYYYYYYPO..',
    '...OYYYYYYO...',
    '..OOYYYYYYOO..',
    '.OYOYYYYYYOYO.',
    '..OOYYYYYYOOY.',
    '...OYY..YYOY..',
    '...OOO..OOO...',
  ]
  const idle2 = [
    '..............',
    '..OO......OO..',
    '..OYO....OYO..',
    '...OYOOOOYO...',
    '...OYYYYYYO...',
    '..OYYOYYOYYO..',
    '..OPYYYYYYPO..',
    '...OYYYYYYO...',
    '..OOYYYYYYOOY.',
    '.OYOYYYYYYOY..',
    '...OYY..YYO...',
    '...OOO..OOO...',
  ]
  const walk1 = [
    '..OO......OO..',
    '..OYO....OYO..',
    '...OYOOOOYO...',
    '...OYYYYYYO...',
    '..OYYOYYOYYO..',
    '..OPYYYYYYPO..',
    '...OYYYYYYO.Y.',
    '..OOYYYYYYOY..',
    '...OYY...YYO..',
    '..OOO.....OOO.',
  ]
  const walk2 = idle1.slice(2)
  const morph1 = [
    '.C.OO....OO.C.',
    '..OYO.CC.OYO..',
    '.C.OYOOOOYO.C.',
    '...OCCCCCC0...',
    '..OCCOCCOCCO..',
    '..OPCCCCCCPO..',
    '.C.OYYYYYYO.C.',
    '...OYY..YYO...',
    '...OOO..OOO...',
  ].map(r => r.replace('0', 'O'))

  const work1 = [
    '..OO......OO....',
    '..OYO....OYO.CC.',
    '...OYOOOOYO..CC.',
    '..OYYOYYOYYOCCC.',
    '..OPYYYYYYPO....',
    '...OYYYYYYO.....',
    '...OYY..YYO.....',
    '...OOO..OOO.....',
  ]
  const work2 = [
    '..OO......OO....',
    '..OYO....OYO....',
    '...OYOOOOYO.CCC.',
    '..OYYOYYOYYOCC..',
    '..OPYYYYYYPO.CC.',
    '...OYYYYYYO.....',
    '...OYY..YYO.....',
    '...OOO..OOO.....',
  ]
  const finisher1 = [
    '..OO......OO........',
    '..OYO....OYO..YYYY..',
    '...OYOOOOYO.YYCCCCYY',
    '..OYYOYYOYYOYCCCCCCY',
    '..OPYYYYYYPO.YYCCCCY',
    '...OYYYYYYO....YYYY.',
    '...OYY..YYO.........',
    '...OOO..OOO.........',
  ]
  const finisher2 = [
    '..OO......OO..YYYY..',
    '..OYO....OYOYYCCCCYY',
    '...OYOOOOYOYCCCCCCCC',
    '..OYYOYYOYYOCCCCCCCC',
    '..OPYYYYYYPOYYCCCCYY',
    '...OYYYYYYO...YYYY..',
    '...OYY..YYO.........',
    '...OOO..OOO.........',
  ]
  const ko1 = [
    '...C......C...',
    '..OO......OO..',
    '...OYOOOOYO...',
    '..OYXYYYYXYO..',
    '..OPYYYYYYPO..',
    '...OOOOOOOO...',
  ]

  return [
    [idle1, idle2],
    [walk1, walk2, walk1, walk2],
    [morph1, idle1],
    [work1, work2],
    [finisher1, finisher2],
    [ko1, idle2],
  ]
}

const STARTERS = [
  {
    id: 'crimson-ranger',
    name: 'Crimson Ranger',
    tagline: 'Tactical Sentai leader — morphs on session start & slashes bugs on commit',
    themeColor: '#ef4444',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b',
      R: '#ef4444',
      S: '#38bdf8',
      W: '#f8fafc',
      B: '#facc15',
      G: '#facc15',
      Y: '#fde047',
      C: '#67e8f9',
      X: '#f97316',
    },
    strips: makeSentaiFrames({ dragonShield: false }),
  },
  {
    id: 'emerald-ranger',
    name: 'Dragon Ranger',
    tagline: 'Armored sixth ranger with golden dragon shield & emerald plasma wave',
    themeColor: '#10b981',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a',
      R: '#10b981',
      S: '#0284c7',
      W: '#f8fafc',
      B: '#eab308',
      G: '#facc15',
      Y: '#4ade80',
      C: '#a7f3d0',
      X: '#fbbf24',
    },
    strips: makeSentaiFrames({ dragonShield: true }),
  },
  {
    id: 'iron-vanguard',
    name: 'Iron Vanguard',
    tagline: 'Mark-VII chibi Avenger with glowing arc core & repulsor beam finisher',
    themeColor: '#f59e0b',
    bgHex: '#00ff00',
    palette: {
      O: '#1c1917',
      R: '#dc2626',
      S: '#67e8f9',
      W: '#f59e0b',
      B: '#38bdf8',
      G: '#dc2626',
      Y: '#bae6fd',
      C: '#38bdf8',
      X: '#ef4444',
    },
    strips: makeSentaiFrames({ dragonShield: false }),
  },
  {
    id: 'volt-beast',
    name: 'Volt Striker',
    tagline: 'High-voltage pocket companion with thunderbolt finishers',
    themeColor: '#eab308',
    bgHex: '#008080',
    palette: {
      O: '#1e1b4b',
      Y: '#facc15',
      P: '#ef4444',
      C: '#67e8f9',
      X: '#ca8a04',
    },
    strips: makeVoltBeastFrames(),
  },
]

const sheetsDir = join(ROOT, 'examples', 'sheets')
const packsDir = join(ROOT, 'packs')
mkdirSync(sheetsDir, { recursive: true })
mkdirSync(packsDir, { recursive: true })

const stateMapExplicit = {
  idle: 'strip_0',
  walk: 'strip_1',
  morph: 'strip_2',
  work: 'strip_3',
  think: 'strip_0',
  guard: 'strip_2',
  finisher: 'strip_4',
  ko: 'strip_5',
}

for (const hero of STARTERS) {
  const sheet = buildSheetFromAsciiStrips(hero.palette, hero.strips, hero.bgHex)
  const sheetPath = join(sheetsDir, `${hero.id}-sheet.png`)
  writeFileSync(sheetPath, encodePng(sheet.width, sheet.height, sheet.data))

  const decoded = decodePng(readFileSync(sheetPath))
  const outDir = join(packsDir, hero.id)
  const manifest = compileSheetToHeroPack({
    id: hero.id,
    name: hero.name,
    tagline: hero.tagline,
    themeColor: hero.themeColor,
    sheetWidth: decoded.width,
    sheetHeight: decoded.height,
    sheetRgba: decoded.data,
    outputDir: outDir,
    stateMap: stateMapExplicit,
    canvasSize: { width: 24, height: 18 },
    pngScale: 3,
  })

  console.log(
    `✓ Built starter "${manifest.name}" -> ${manifest.totalIslandsDetected} islands across ${manifest.totalStripsDetected} strips (removed bg ${manifest.detectedBgHex.join(',')})`
  )
}
