#!/usr/bin/env node

/**
 * Full Character Generator & Pack Compiler for Claude Hero Mod
 * Generates 21 iconic pixel-art hero sprite sheets (Super Sentai, Power Rangers, Avengers, Companions)
 * and compiles them into production-ready .hero packs with PNG, SVG, and Truecolor Half-Block ANSI frames.
 */

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { encodePng, decodePng } from '../src/compiler/png.mjs'
import { hexToRgb } from '../src/compiler/slicer.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

function buildSheetFromAsciiStrips(palette, strips, bgHex = '#ff00ff') {
  const sheetW = 200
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

  // Top header banner (auto-filtered by slicer)
  for (let y = 3; y < 9; y++) {
    for (let x = 6; x < 185; x++) {
      putPx(x, y, (x + y) % 5 === 0 ? '#ffffff' : '#1e293b')
    }
  }

  // 1-color palette swatches (auto-filtered by slicer)
  const swatchColors = Object.values(palette).filter(Boolean)
  swatchColors.forEach((hex, idx) => {
    const sx = 168 + (idx % 3) * 8
    const sy = 14 + Math.floor(idx / 3) * 8
    for (let dy = 0; dy < 6; dy++) {
      for (let dx = 0; dx < 6; dx++) {
        putPx(sx + dx, sy + dy, hex)
      }
    }
  })

  // Animation strip rows aligned on foot baseline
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

/**
 * Flexible Humanoid / Ranger Frame Generator
 * Supports custom visors, chest badges, shields, capes, and weapons
 */
function makeHumanoidFrames(opts = {}) {
  const visor = opts.visor ?? 'SSSSSS'
  const visorRow2 = opts.visor2 ?? visor
  const chest1 = opts.chest1 ?? '..RRWWWWWWRR..'
  const chest2 = opts.chest2 ?? '...RRRWWWRRR..'
  const helmAcc = opts.helmAcc ?? '....OOOOOO....'
  const cape = opts.cape === true
  const weapon = opts.weapon ?? 'blaster' // 'sword' | 'blaster' | 'shield' | 'hammer' | 'bow' | 'axe' | 'claws'

  const capeBackL = cape ? 'V' : '.'
  const capeBackR = cape ? 'V' : '.'

  const idle1 = [
    helmAcc,
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    `..OR${visor}RO..`,
    `..OR${visorRow2}RO..`,
    '..ORWWWWWWRO..',
    `..${capeBackL}OOOOOOOO${capeBackR}..`,
    `..${capeBackL}OOOOOOOOOO${capeBackR}..`,
    chest1,
    chest2,
    `..WWOOOOOOWW..`,
    '...OORBBROO...',
    '...ORRRRRRO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const idle2 = [
    '..............',
    helmAcc,
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    `..OR${visor}RO..`,
    `..OR${visorRow2}RO..`,
    '..ORWWWWWWRO..',
    `..${capeBackL}OOOOOOOO${capeBackR}..`,
    `..${capeBackL}OOOOOOOOOO${capeBackR}..`,
    chest1,
    chest2,
    `..WWOOOOOOWW..`,
    '...OORBBROO...',
    '...ORRRRRRO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const walk1 = [
    helmAcc,
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    `..OR${visor}RO..`,
    `..OR${visorRow2}RO..`,
    '..ORWWWWWWRO..',
    '...OOOOOOOO...',
    chest1,
    chest2,
    '..WW.OOOO..WW.',
    '....ORBBRO....',
    '...ORR..RRO...',
    '..OWW....WWO..',
    '..OOO....OOO..',
  ]

  const walk2 = idle1.slice(2)

  const walk3 = [
    helmAcc,
    '...ORRRRRRO...',
    '..ORRRRRRRRO..',
    `..OR${visor}RO..`,
    `..OR${visorRow2}RO..`,
    '..ORWWWWWWRO..',
    '...OOOOOOOO...',
    chest1,
    chest2,
    '.WW..OOOO.WW..',
    '....ORBBRO....',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  const morph1 = [
    '..Y...YY...Y..',
    helmAcc,
    '.Y.ORRRRRRO.Y.',
    `..OR${visor}RO..`,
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
    `..OY${visor}YO..`,
    '..OYWWWWWWYO..',
    '...OOOOOOOO...',
    '..CCOOOOOOCC..',
    chest1,
    '..CCWWWWWWCC..',
    '...OORBBROO...',
    '...ORR..RRO...',
    '...OWW..WWO...',
    '...OOO..OOO...',
  ]

  // Weapon / Work poses
  let workWep1 = '...CC.'
  let workWep2 = '..CCC.'
  if (weapon === 'shield') {
    workWep1 = '.SSSS.'
    workWep2 = 'SSWWSS'
  } else if (weapon === 'hammer') {
    workWep1 = '.GGGG.'
    workWep2 = 'GGWWGG'
  }

  const work1 = [
    '....OOOOOO........',
    '...ORRRRRRO...' + workWep1,
    `..OR${visor}RO..` + workWep2,
    '..ORWWWWWWRO.CCC..',
    '...OOOOOOOO..CC...',
    chest1 + '....',
    chest2 + 'WW....',
    '....ORBBRO........',
    '...ORR..RRO.......',
    '...OWW..WWO.......',
    '...OOO..OOO.......',
  ]

  const work2 = [
    '....OOOOOO........',
    '...ORRRRRRO.......',
    `..OR${visor}RO......`,
    '..ORWWWWWWRO......',
    '...OOOOOOOO...' + workWep2,
    chest1 + workWep1,
    chest2 + 'WWCC..',
    '....ORBBRO........',
    '...ORR..RRO.......',
    '...OWW..WWO.......',
    '...OOO..OOO.......',
  ]

  // Variable width finisher
  const finisher1 = [
    '....OOOOOO............',
    '...ORRRRRRO...........',
    `..OR${visor}RO..........`,
    '..ORWWWWWWRO..YYYYYY..',
    '...OOOOOOOO..YCCCCCCY.',
    chest1 + 'YCCCCCCY',
    chest2 + 'YCCCCCCY..',
    '....ORBBRO....YYYYYY..',
    '...ORR..RRO...........',
    '...OWW..WWO...........',
    '...OOO..OOO...........',
  ]

  const finisher2 = [
    '....OOOOOO............',
    '...ORRRRRRO...........',
    `..OR${visor}RO...YYYY...`,
    '..ORWWWWWWRO.YYCCCCYY.',
    '...OOOOOOOO.YCCCCCCCCY',
    chest1 + 'CCCCCCCC',
    chest2 + 'YCCCCCCCCY',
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

function makePlatformerPlumberFrames(primaryCh = 'R', overallsCh = 'B') {
  const capRow1 = `....${primaryCh}${primaryCh}${primaryCh}${primaryCh}${primaryCh}....`
  const capRow2 = `...${primaryCh}${primaryCh}${primaryCh}${primaryCh}${primaryCh}${primaryCh}${primaryCh}${primaryCh}...`
  const faceRow = '..SSOOOOOO....' // Skin & mustache
  const body1 = `...${primaryCh}${primaryCh}${overallsCh}${overallsCh}${overallsCh}${primaryCh}${primaryCh}..`
  const body2 = `..${primaryCh}${primaryCh}${primaryCh}${overallsCh}${overallsCh}${primaryCh}${primaryCh}${primaryCh}.`
  const over1 = `...${overallsCh}${overallsCh}${overallsCh}${overallsCh}${overallsCh}${overallsCh}...`
  const over2 = `...${overallsCh}${overallsCh}..${overallsCh}${overallsCh}...`

  const idle1 = [
    capRow1, capRow2, '..SSOSSSSO....', faceRow,
    body1, body2, over1, over2,
    '...OO....OO...',
  ]
  const idle2 = [
    '..............',
    capRow1, capRow2, '..SSOSSSSO....', faceRow,
    body1, body2, over1, over2,
    '...OO....OO...',
  ]
  const walk1 = [
    capRow1, capRow2, '..SSOSSSSO....', faceRow,
    body1, body2, over1,
    '..OOO....OOO..',
  ]
  const walk2 = idle1.slice(1)
  const morph1 = [
    '..Y...YY...Y..',
    capRow1, capRow2, faceRow,
    '..YYYYYYYYYY..',
    body1, over1, over2,
    '...OO....OO...',
  ]
  const work1 = [
    capRow1 + '....',
    capRow2 + '.CC.',
    '..SSOSSSSO..CC.',
    faceRow + 'CCC.',
    body1 + '....',
    over1 + '....',
    over2 + '....',
    '...OO....OO...',
  ]
  const finisher1 = [
    capRow1 + '............',
    capRow2 + '..YYYYYY....',
    faceRow + '.YCCCCCCY...',
    body1 + 'YCCCCCCY....',
    over1 + '..YYYYYY....',
    over2 + '............',
    '...OO....OO.........',
  ]
  const ko1 = [
    '...OOOOOOOO...',
    capRow2,
    '..SSXSSSSXSS..',
    over1, over2,
  ]

  return [
    [idle1, idle2],
    [walk1, walk2, walk1, walk2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeHedgehogFrames(bodyCh = 'B', shoeCh = 'R') {
  const quill1 = `...${bodyCh}${bodyCh}${bodyCh}${bodyCh}${bodyCh}...`
  const quill2 = `..${bodyCh}${bodyCh}${bodyCh}${bodyCh}${bodyCh}${bodyCh}${bodyCh}..`
  const face1 = `..${bodyCh}WWOO...${bodyCh}.`
  const belly = `...${bodyCh}SSSS${bodyCh}...`
  const legs = `...${shoeCh}${shoeCh}..${shoeCh}${shoeCh}...`

  const idle1 = [quill1, quill2, face1, belly, legs, '..WW....WW..']
  const idle2 = ['............', quill1, quill2, face1, belly, legs, '..WW....WW..']
  const walk1 = [quill1, quill2, face1, belly, '..WWWW..WWWW']
  const morph1 = ['.Y..YYYY..Y.', quill1, quill2, face1, belly, legs]
  const work1 = [quill1 + '..', quill2 + '.C', face1 + 'CC', belly + '..', legs + '..']
  const finisher1 = [
    quill1 + '............',
    quill2 + '.YYCCCCYY...',
    face1 + 'YCCCCCCCCY..',
    belly + '..YYCCCCYY..',
    legs + '............',
  ]
  const ko1 = ['...OOOOOO...', quill2, face1, belly]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeMegaManFrames() {
  const helm1 = '....BBBBBB....'
  const helm2 = '...BBCCCCBB...'
  const face = '..BCSSOOSSBC..'
  const chest = '...BBCCCCBB...'
  const buster = '...BBBBBBBB.CC'
  const legs = '...BB....BB...'
  const boots = '..CCCC..CCCC..'

  const idle1 = [helm1, helm2, face, chest, '..WWOOOOOOWW..', legs, boots]
  const idle2 = ['..............', helm1, helm2, face, chest, '..WWOOOOOOWW..', legs, boots]
  const walk1 = [helm1, helm2, face, chest, '...CCCC..CCCC.']
  const morph1 = ['.C..YYYYYY..C.', helm1, helm2, face, chest, legs, boots]
  const work1 = [helm1 + '....', helm2 + '....', face + '....', buster, legs + '....', boots + '....']
  const finisher1 = [
    helm1 + '............',
    helm2 + '..YYYYYY....',
    face + '.YCCCCCCY...',
    buster + 'CCCCCCCCCCCC',
    legs + '..YYYYYY....',
    boots + '............',
  ]
  const ko1 = ['...BBBBBBBB...', helm2, face, chest]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeDragonFrames() {
  const horns = '.O.OO....OO.O.'
  const head = '..OOOOOOOOOO..'
  const eyes = '..OORRGGGROO..'
  const wings = 'OO..OOOOOO..OO'
  const body = '.OOOOOYYOOOOO.'
  const legs = '..OOOO..OOOO..'
  const tail = '...OO....OO.Y.'

  const idle1 = [horns, head, eyes, wings, body, legs, tail]
  const idle2 = ['..............', horns, head, eyes, wings, body, legs, tail]
  const walk1 = [horns, head, eyes, wings, body, '..OOOOOO..OOOO']
  const morph1 = ['.Y.YYYYYYYY.Y.', horns, head, eyes, wings, body, legs]
  const work1 = [horns + '..', head + '..', eyes + 'CC', wings + '..', body + '..', legs + '..']
  const finisher1 = [
    horns + '............',
    head + '..YYYYYY....',
    eyes + '.YCCCCCCY...',
    wings + 'YCCCCCCCCCCY',
    body + '..YYYYYY....',
    legs + '............',
  ]
  const ko1 = ['...OOOOOOOO...', head, eyes, body]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeLordZeddFrames() {
  const staff = '..ZZ'
  const head1 = '...SSSSSSSS...'
  const head2 = '..SSRRRRRRSS..' // Red visor
  const rib1 = '...SSRRRRSS...'
  const rib2 = '..SSSRRRRSSS..'
  const legs = '...SS....SS...'

  const idle1 = [head1, head2, '..SSSSSSSSSS..', rib1, rib2, '..SSSSSSSSSS..', legs, '..OOOO..OOOO..']
  const idle2 = ['..............', head1, head2, '..SSSSSSSSSS..', rib1, rib2, legs, '..OOOO..OOOO..']
  const walk1 = [head1, head2, '..SSSSSSSSSS..', rib1, rib2, '...SSSS..SSSS.']
  const morph1 = ['.R.RRRRRRRR.R.', head1, head2, rib1, rib2, legs]
  const work1 = [head1 + staff, head2 + staff, rib1 + staff, rib2 + staff, legs + staff]
  const finisher1 = [
    head1 + '............',
    head2 + '..RRRRRR....',
    rib1 + '.RRRRRRRRR..',
    rib2 + 'RRRRRRRRRRRR',
    legs + '..RRRRRR....',
  ]
  const ko1 = ['...SSSSSSSS...', head2, rib1, rib2]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeRitaRepulsaFrames() {
  const horns = 'O...OOOOOO...O'
  const horns2 = '.O..OOOOOO..O.'
  const face = '...GGSSGGSS...'
  const gown1 = '..GGGGGGGGGG..'
  const gown2 = '.GGGGGGGGGGGG.'
  const staff = '..YY'

  const idle1 = [horns, horns2, face, '..GGGGGGGGGG..', gown1, gown2, '..OOOOOOOOOO..']
  const idle2 = ['..............', horns, horns2, face, gown1, gown2, '..OOOOOOOOOO..']
  const walk1 = [horns, horns2, face, gown1, gown2, '.OOOOOOOOOOOO.']
  const morph1 = ['.Y.YYYYYYYY.Y.', horns, horns2, face, gown1, gown2]
  const work1 = [horns + staff, horns2 + staff, face + staff, gown1 + staff, gown2 + staff]
  const finisher1 = [
    horns + '............',
    horns2 + '..YYYYYY....',
    face + '.YCCCCCCY...',
    gown1 + 'YCCCCCCCCCCY',
    gown2 + '..YYYYYY....',
  ]
  const ko1 = ['...OOOOOOOO...', face, gown1, gown2]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeIvanOozeFrames() {
  const crown = '...YYYYYYYY...'
  const head = '...PPPPPPPP...'
  const eyes = '..PPCCOOCCPP..'
  const ooze1 = '.PPPPPPPPPPPP.'
  const ooze2 = 'PPPPPPPPPPPPPP'

  const idle1 = [crown, head, eyes, '..PPPPPPPPPP..', ooze1, ooze2, '..PPPP..PPPP..']
  const idle2 = ['..............', crown, head, eyes, '..PPPPPPPPPP..', ooze1, ooze2]
  const walk1 = [crown, head, eyes, ooze1, ooze2, 'PPPPPP..PPPPPP']
  const morph1 = ['.C.CCCCCCCC.C.', crown, head, eyes, ooze1, ooze2]
  const work1 = [crown + '..', head + '..', eyes + 'CC', ooze1 + 'CC', ooze2 + '..']
  const finisher1 = [
    crown + '............',
    head + '............',
    eyes + '..CCCCCC....',
    ooze1 + '.CCCCCCCCCC.',
    ooze2 + 'CCCCCCCCCCCC',
  ]
  const ko1 = ['...PPPPPPPP...', eyes, ooze1]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeDinozordFrames() {
  const snout = '..OOOOOOOO....'
  const teeth = '..OOWWWWWW....'
  const neck = '...OORRRRO....'
  const body = '.OORRRRRRRROO.'
  const legs = '..OORR..RROO..'
  const tail = '...OO....OO.Y.'

  const idle1 = [snout, teeth, neck, body, legs, tail]
  const idle2 = ['..............', snout, teeth, neck, body, legs, tail]
  const walk1 = [snout, teeth, neck, body, '..OORRRROO..OO']
  const morph1 = ['.Y.YYYYYYYY.Y.', snout, teeth, body, legs]
  const work1 = [snout + '..', teeth + 'WW', body + '..', legs + '..']
  const finisher1 = [
    snout + '............',
    teeth + '..YYYYYY....',
    neck + '.YCCCCCCY...',
    body + 'YCCCCCCCCCCY',
    legs + '..YYYYYY....',
  ]
  const ko1 = ['...OOOOOOOO...', teeth, body]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeJerryFrames() {
  const ears = '..YY......YY..'
  const inner = '..YP......PY..'
  const head = '...YYYYYYYY...'
  const face = '...YYPPWWYY...'
  const body = '...YYSSYY.....'
  const feet = '....PP..PP....'

  const idle1 = [ears, inner, head, face, body, feet]
  const idle2 = ['..............', ears, inner, head, face, body, feet]
  const walk1 = [ears, inner, head, face, body, '...PPPP..PPPP.']
  const morph1 = ['.Y.YYYYYYYY.Y.', ears, inner, head, face, body]
  const work1 = [ears + '..', inner + '..', head + 'YY', face + 'YY', body, feet]
  const finisher1 = [
    ears + '............',
    inner + '..YYYYYYYY..',
    head + '.YYYYYYYYYY.',
    face + 'YYYYYYYYYYYY',
    body + '..YYYYYYYY..',
  ]
  const ko1 = ['...YYYYYYYY...', face, body]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeTomFrames() {
  const ears = '..GG......GG..'
  const head = '..GGWWWWWWGG..'
  const face = '..GGYYWWYYGG..'
  const body1 = '..GGGGWWGGGG..'
  const body2 = '..GGGGWWGGGG.G'
  const paws = '...WW....WW...'

  const idle1 = [ears, head, face, body1, body2, paws]
  const idle2 = ['..............', ears, head, face, body1, body2, paws]
  const walk1 = [ears, head, face, body1, body2, '..WWWW..WWWW..']
  const morph1 = ['.Y.YYYYYYYY.Y.', ears, head, face, body1, paws]
  const work1 = [ears + '..', head + '..', face + 'MM', body1 + 'MM', body2, paws]
  const finisher1 = [
    ears + '............',
    head + '..MMMMMMMM..',
    face + '.MMMMMMMMMM.',
    body1 + 'MMMMMMMMMMMM',
    body2 + '..MMMMMMMM..',
  ]
  const ko1 = ['...GGGGGGGG...', face, body1]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeDoraemonFrames() {
  const earless = '....BBBBBBBB....'
  const head = '...BBWWWWWWBB...'
  const face = '...BBWRRWWWRR...'
  const bell = '.....YYYYYY.....'
  const body1 = '...BBWWWWWWBB...'
  const body2 = '...BBWWPWWWWBB...'
  const feet = '....WW....WW....'

  const idle1 = [earless, head, face, bell, body1, body2, feet]
  const idle2 = ['................', earless, head, face, bell, body1, feet]
  const walk1 = [earless, head, face, bell, body1, '...WWW....WWW...']
  const morph1 = ['.Y.YYYYYYYYYY.Y.', earless, head, face, bell, body1, feet]
  const work1 = [earless + '..', head + '..', face + 'YY', bell + 'YY', body1, feet]
  const finisher1 = [
    earless + '............',
    head + '..YYYYYYYY..',
    face + '.YYYYYYYYYY.',
    bell + 'YYYYYYYYYYYY',
    body1 + '..YYYYYYYY..',
  ]
  const ko1 = ['...BBBBBBBBBB...', face, body1]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
  ]
}

function makeGokuFrames() {
  const hair1 = '...KK..KKKK..KK...'
  const hair2 = '..KKKKKKKKKKKKK..'
  const face = '...SSSKKSSKKSSS...'
  const gi1 = '....RRRBBRRR.....'
  const gi2 = '...RRRRBBBBRRRR...'
  const belt = '....BBBBBBBB.....'
  const pants = '....RRR....RRR....'
  const boots = '...BBBB....BBBB...'

  const idle1 = [hair1, hair2, face, gi1, gi2, belt, pants, boots]
  const idle2 = ['..................', hair1, hair2, face, gi1, gi2, pants, boots]
  const walk1 = [hair1, hair2, face, gi1, gi2, belt, '...RRRR....RRRR...', boots]
  const morph1 = ['.Y.YYYYYYYYYYYY.Y.', hair1, hair2, face, gi1, gi2, boots]
  const work1 = [hair1, hair2, face, gi1 + '..', gi2 + 'CC', belt + 'CC', boots]
  const finisher1 = [
    hair1 + '............',
    hair2 + '..CCCCCCCC..',
    face + 'CCCCCCCCCCCC',
    gi1 + 'CCCCCCCCCCCC',
    gi2 + '..CCCCCCCC..',
  ]
  const ko1 = ['...KKKKKKKKKKK...', face, gi1, gi2]

  return [
    [idle1, idle2],
    [walk1, idle1, walk1, idle2],
    [morph1, idle1],
    [work1, work1],
    [finisher1, finisher1],
    [ko1, idle2],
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

/**
 * 21 Character Roster Specifications
 */
export const HERO_CATALOG = [
  // --- 1. MIGHTY MORPHIN / ZYURANGER SQUAD ---
  {
    id: 'crimson-ranger',
    name: 'Crimson Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'Tactical Sentai leader — morphs on session start & slashes bugs on commit',
    themeColor: '#ef4444',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#ef4444', S: '#38bdf8', W: '#f8fafc',
      B: '#facc15', G: '#facc15', Y: '#fde047', C: '#67e8f9', X: '#f97316',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRRWWWRRR..',
      weapon: 'sword',
    }),
  },
  {
    id: 'emerald-ranger',
    name: 'Dragon Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'Armored sixth ranger with golden dragon shield & emerald plasma wave',
    themeColor: '#10b981',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#10b981', S: '#0284c7', W: '#f8fafc',
      B: '#eab308', G: '#facc15', Y: '#4ade80', C: '#a7f3d0', X: '#fbbf24',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..GGGGGGGGGG..',
      chest2: '...GGRWWWRGG..',
      weapon: 'sword',
    }),
  },
  {
    id: 'cobalt-ranger',
    name: 'Cobalt Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'Tricera genius tactician — computes deep reasoning algorithms with twin lances',
    themeColor: '#2563eb',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#2563eb', S: '#93c5fd', W: '#f8fafc',
      B: '#facc15', G: '#60a5fa', Y: '#fde047', C: '#38bdf8', X: '#3b82f6',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      helmAcc: '..S.OOOOOO.S..',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRRWWWRRR..',
      weapon: 'sword',
    }),
  },
  {
    id: 'amber-ranger',
    name: 'Amber Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'Sabertooth speedster — compacts context buffers and organizes codebase at velocity',
    themeColor: '#eab308',
    bgHex: '#ff00ff',
    palette: {
      O: '#1c1917', R: '#eab308', S: '#fef08a', W: '#f8fafc',
      B: '#ca8a04', G: '#fde047', Y: '#facc15', C: '#fef9c3', X: '#f59e0b',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRRWWWRRR..',
      weapon: 'claws',
    }),
  },
  {
    id: 'rose-ranger',
    name: 'Rose Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'Ptera aerial marksman — inspects files and web links with pinpoint bow precision',
    themeColor: '#ec4899',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#ec4899', S: '#fbcfe8', W: '#f8fafc',
      B: '#facc15', G: '#f472b6', Y: '#fdf2f8', C: '#f43f5e', X: '#db2777',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRRWWWRRR..',
      weapon: 'bow',
    }),
  },
  {
    id: 'shadow-ranger',
    name: 'Shadow Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'Mammoth heavy bruiser — anchors git commits with unbreakable obsidian power axe',
    themeColor: '#475569',
    bgHex: '#ff00ff',
    palette: {
      O: '#09090b', R: '#334155', S: '#94a3b8', W: '#f8fafc',
      B: '#facc15', G: '#64748b', Y: '#e2e8f0', C: '#cbd5e1', X: '#1e293b',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRRWWWRRR..',
      weapon: 'axe',
    }),
  },
  {
    id: 'astral-ranger',
    name: 'Astral Ranger',
    team: 'Zyuranger / Mighty Morphin',
    tagline: 'White Tiger commander — summons legendary skill invocations with enchanted Saba cutlass',
    themeColor: '#f8fafc',
    bgHex: '#ff00ff',
    palette: {
      O: '#09090b', R: '#f8fafc', S: '#38bdf8', W: '#18181b',
      B: '#eab308', G: '#facc15', Y: '#fef08a', C: '#e0f2fe', X: '#fbbf24',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..GGWWWWWWGG..',
      chest2: '...GGWBBBWGG..',
      weapon: 'sword',
    }),
  },

  // --- 2. THE SPRITERS RESOURCE ICONIC SENTAI REMAINDER ---
  {
    id: 'deka-red',
    name: 'Deka Red',
    team: 'Tokusou Sentai Dekaranger / SPD',
    tagline: 'Intergalactic patrol detective (Asset #577612) — double-action Deka blasters & protocol inspection',
    themeColor: '#dc2626',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#dc2626', S: '#f87171', W: '#ffffff',
      B: '#38bdf8', G: '#fbbf24', Y: '#fef08a', C: '#60a5fa', X: '#b91c1c',
    },
    strips: makeHumanoidFrames({
      helmAcc: '..B.OOOOOO.B..', // Police siren ears
      visor: 'SSSSSS',
      chest1: '..RRW.RRRRRR..', // Asymmetric #1 badge
      chest2: '..RRWW.RRRRR..',
      weapon: 'blaster',
    }),
  },
  {
    id: 'deka-blue',
    name: 'Deka Blue',
    team: 'Tokusou Sentai Dekaranger / SPD',
    tagline: 'SPD sniper tactician — handles MCP connections and protocol diagnostics with pinpoint sights',
    themeColor: '#1d4ed8',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#1d4ed8', S: '#60a5fa', W: '#ffffff',
      B: '#ef4444', G: '#fbbf24', Y: '#bfdbfe', C: '#93c5fd', X: '#1e40af',
    },
    strips: makeHumanoidFrames({
      helmAcc: '..B.OOOOOO.B..',
      visor: 'SSSSSS',
      chest1: '..RRWW.RRRRR..', // Asymmetric #2 badge
      chest2: '..RR.W.RRRRR..',
      weapon: 'blaster',
    }),
  },
  {
    id: 'gokai-red',
    name: 'Gokai Red',
    team: 'Kaizoku Sentai Gokaiger',
    tagline: 'Galactic pirate captain — installs plugins & loots bounties with dual Gokai cutlass & flintlock',
    themeColor: '#b91c1c',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#b91c1c', S: '#0284c7', W: '#f8fafc',
      B: '#facc15', G: '#eab308', Y: '#fef08a', C: '#ef4444', X: '#7f1d1d',
    },
    strips: makeHumanoidFrames({
      helmAcc: '..G.OOOOOO.G..',
      visor: 'SSSSSS',
      chest1: '..RRGGGGGGGG..', // Pirate coat lapels
      chest2: '...RRGGGGGRR..',
      weapon: 'sword',
    }),
  },
  {
    id: 'shinken-red',
    name: 'Shinken Red',
    team: 'Samurai Sentai Shinkenger',
    tagline: 'Samurai lord — channels deep meditative reasoning with the giant Rekka Daizantou flame blade',
    themeColor: '#991b1b',
    bgHex: '#ff00ff',
    palette: {
      O: '#09090b', R: '#b91c1c', S: '#09090b', W: '#f8fafc', // Black kanji faceplate
      B: '#facc15', G: '#eab308', Y: '#f97316', C: '#fdba74', X: '#7f1d1d',
    },
    strips: makeHumanoidFrames({
      visor: 'SS..SS', // "火" kanji stylized mask
      visor2: '..SS..',
      chest1: '..RROOOOOORR..',
      chest2: '...RRWWWRRR..',
      weapon: 'sword',
    }),
  },
  {
    id: 'akaranger',
    name: 'Akaranger',
    team: 'Himitsu Sentai Goranger (1975)',
    tagline: 'The First Sentai Pioneer — kicks off sessions with the legendary Red Viche bird whip',
    themeColor: '#c2410c',
    bgHex: '#ff00ff',
    palette: {
      O: '#1c1917', R: '#dc2626', S: '#facc15', W: '#f8fafc', // Yellow goggles!
      B: '#facc15', G: '#eab308', Y: '#fef08a', C: '#f87171', X: '#991b1b',
      V: '#e2e8f0', // Flowing silver cape
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRBBBBBBRR..',
      chest2: '...RRWWWRRR..',
      cape: true,
      weapon: 'sword',
    }),
  },
  {
    id: 'bun-red',
    name: 'Bun Red',
    team: 'Bakuage Sentai Boonboomger',
    tagline: 'High-octane delivery racer — revs up terminal commands & builds at maximum tachometer speed',
    themeColor: '#ea580c',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#ea580c', S: '#f8fafc', W: '#18181b', // White tire-gauge visor
      B: '#38bdf8', G: '#facc15', Y: '#fed7aa', C: '#f97316', X: '#c2410c',
    },
    strips: makeHumanoidFrames({
      visor: 'SOWWOS',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRWWWRRR..',
      weapon: 'blaster',
    }),
  },
  {
    id: 'ginga-red',
    name: 'Ginga Red',
    team: 'Seijuu Sentai Gingaman / Lost Galaxy',
    tagline: 'Wild Starbeast warrior — protects repository stability with raging lion beast fangs',
    themeColor: '#b91c1c',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#dc2626', S: '#38bdf8', W: '#ffffff',
      B: '#facc15', G: '#eab308', Y: '#fef08a', C: '#f87171', X: '#991b1b',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..WW.WW.WWWW..', // Jagged tooth pattern
      chest2: '...WWWWWWWW...',
      weapon: 'sword',
    }),
  },
  {
    id: 'zyuoh-eagle',
    name: 'Zyuoh Eagle',
    team: 'Doubutsu Sentai Zyuohger',
    tagline: 'Sky champion — glides through file diffs with blocky retro eagle pixel-wings',
    themeColor: '#ef4444',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#ef4444', S: '#facc15', W: '#f8fafc',
      B: '#10b981', G: '#06b6d4', Y: '#fef08a', C: '#f87171', X: '#b91c1c',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRBBBBBBRR..',
      chest2: '...RRGGGRRR..',
      weapon: 'sword',
    }),
  },
  {
    id: 'lupin-red',
    name: 'Lupin Red',
    team: 'Kaitou Sentai Lupinranger',
    tagline: 'Gentleman phantom thief — stealthily recovers lost state and retrieves remote artifacts',
    themeColor: '#be123c',
    bgHex: '#ff00ff',
    palette: {
      O: '#09090b', R: '#be123c', S: '#09090b', W: '#f8fafc',
      B: '#facc15', G: '#eab308', Y: '#fde047', C: '#fb7185', X: '#881337',
      V: '#be123c', // Red cape
    },
    strips: makeHumanoidFrames({
      helmAcc: '..O.OOOOOO.O..', // Top-hat visor silhouette
      visor: 'RRRRRR',
      chest1: '..RROOOOOORR..',
      chest2: '...RROOORRR..',
      cape: true,
      weapon: 'sword',
    }),
  },

  // --- 3. AVENGERS / MARVEL CROSSOVER (PROMPT #1 USER REQUEST) ---
  {
    id: 'iron-vanguard',
    name: 'Iron Vanguard',
    team: 'Armored Avengers',
    tagline: 'Mark-VII chibi Avenger with glowing arc core & repulsor beam finisher',
    themeColor: '#f59e0b',
    bgHex: '#00ff00',
    palette: {
      O: '#1c1917', R: '#dc2626', S: '#67e8f9', W: '#f59e0b',
      B: '#38bdf8', G: '#dc2626', Y: '#bae6fd', C: '#38bdf8', X: '#ef4444',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRWWWWWWRR..',
      chest2: '...RRRBBBRRR..', // Arc reactor
      weapon: 'blaster',
    }),
  },
  {
    id: 'star-sentinel',
    name: 'Star Sentinel',
    team: 'Armored Avengers',
    tagline: 'First Avenger guardian — defends workflow safety with circular Vibranium star shield',
    themeColor: '#1d4ed8',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#1d4ed8', S: '#93c5fd', W: '#f8fafc',
      B: '#b91c1c', G: '#f8fafc', Y: '#fef08a', C: '#60a5fa', X: '#1e40af',
    },
    strips: makeHumanoidFrames({
      helmAcc: '..W.OOOOOO.W..', // "A" helmet winglets
      visor: 'SSSSSS',
      chest1: '..RRWWWWWWRR..', // White star
      chest2: '...RRBWWBRRR..', // Red and white torso stripes
      weapon: 'shield',
    }),
  },
  {
    id: 'thunder-god',
    name: 'Thunder God',
    team: 'Armored Avengers',
    tagline: 'Asgardian deity — hammers builds and clears errors with lightning-imbued Mjolnir',
    themeColor: '#0284c7',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#334155', S: '#38bdf8', W: '#f8fafc',
      B: '#ef4444', G: '#94a3b8', Y: '#fde047', C: '#67e8f9', X: '#0284c7',
      V: '#b91c1c', // Crimson Asgard cape
    },
    strips: makeHumanoidFrames({
      helmAcc: '..W.OOOOOO.W..', // Silver helmet wings
      visor: 'SSSSSS',
      chest1: '..RROOOOOORR..', // Silver armor discs
      chest2: '...RROOORRR..',
      cape: true,
      weapon: 'hammer',
    }),
  },
  {
    id: 'arachnid-hero',
    name: 'Arachnid Hero',
    team: 'Armored Avengers',
    tagline: 'Agile web-crawler — crawls internet search, greps codebase, and patches syntax bugs with webs',
    themeColor: '#dc2626',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#dc2626', S: '#f8fafc', W: '#1d4ed8', // Expressive white bug-eyes & blue sides
      B: '#0f172a', G: '#ef4444', Y: '#fde047', C: '#ffffff', X: '#b91c1c',
    },
    strips: makeHumanoidFrames({
      visor: 'SSSSSS',
      chest1: '..RRBBBBBBRR..', // Black spider emblem
      chest2: '...WWRRRRWW...', // Blue side flanks
      weapon: 'blaster',
    }),
  },

  // --- 4. COMPANION MASCOT ---
  {
    id: 'volt-beast',
    name: 'Volt Striker',
    team: 'Elemental Companions',
    tagline: 'High-voltage pocket companion with thunderbolt finishers and dizzy error recovery',
    themeColor: '#eab308',
    bgHex: '#008080',
    palette: {
      O: '#1e1b4b', Y: '#facc15', P: '#ef4444', C: '#67e8f9', X: '#ca8a04',
    },
    strips: makeVoltBeastFrames(),
  },

  // --- 5. THE SPRITERS RESOURCE TITANS (CROSS-FRANCHISE PILLARS) ---
  {
    id: 'super-mario',
    name: 'Super Mario',
    team: 'Nintendo Classics',
    tagline: 'The #1 retro gaming icon from Spriters Resource NES archive — fireball finisher & super mushroom power',
    themeColor: '#ef4444',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#ef4444', B: '#2563eb', S: '#fcd34d',
      Y: '#facc15', C: '#f97316', X: '#7f1d1d',
    },
    strips: makePlatformerPlumberFrames('R', 'B'),
  },
  {
    id: 'luigi',
    name: 'Luigi',
    team: 'Nintendo Classics',
    tagline: 'Super Mario World green plumber — high fluttering jumps & poltergust spirit hunter',
    themeColor: '#10b981',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', R: '#10b981', B: '#1d4ed8', S: '#fcd34d',
      Y: '#34d399', C: '#059669', X: '#064e3b',
    },
    strips: makePlatformerPlumberFrames('R', 'B'),
  },
  {
    id: 'sonic-speed',
    name: 'Sonic Speedster',
    team: 'Sega Genesis Archive',
    tagline: 'Sega supersonic hedgehog from Spriters Resource Genesis archive — spin-dash finisher & supersonic patrol',
    themeColor: '#0284c7',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', B: '#0284c7', R: '#dc2626', W: '#f8fafc',
      S: '#fcd34d', Y: '#38bdf8', C: '#7dd3fc',
    },
    strips: makeHedgehogFrames('B', 'R'),
  },
  {
    id: 'tails-flyer',
    name: 'Tails Flyer',
    team: 'Sega Genesis Archive',
    tagline: 'Twin-tailed fox mechanic from Spriters Resource — helicopter flight & workshop inventor',
    themeColor: '#f59e0b',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', B: '#f59e0b', R: '#dc2626', W: '#f8fafc',
      S: '#fef08a', Y: '#fbbf24', C: '#fde68a',
    },
    strips: makeHedgehogFrames('B', 'R'),
  },
  {
    id: 'mega-man',
    name: 'Mega Buster',
    team: 'Capcom Classics',
    tagline: 'Blue Bomber from Spriters Resource NES Capcom archive — charged plasma beam & weapon copier',
    themeColor: '#0284c7',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', B: '#1d4ed8', C: '#38bdf8', S: '#fed7aa',
      W: '#f8fafc', Y: '#facc15',
    },
    strips: makeMegaManFrames(),
  },
  {
    id: 'pyro-dragon',
    name: 'Pyro Dragon',
    team: 'Elemental Companions',
    tagline: 'Flame-breathing dragon from Spriters Resource Pokémon GBA archive — seismic toss & flamethrower finisher',
    themeColor: '#ea580c',
    bgHex: '#ff00ff',
    palette: {
      O: '#1c1917', R: '#ea580c', G: '#10b981', Y: '#fde047',
      C: '#fdba74',
    },
    strips: makeDragonFrames(),
  },

  // --- 6. SPRITERS RESOURCE VILLAINS & ZORDS ---
  {
    id: 'lord-zedd',
    name: 'Lord Zedd',
    team: 'Spriters Resource Villains',
    tagline: 'Emperor of Evil (Asset #577096) — silver ribbed exoskeleton & lightning staff finisher',
    themeColor: '#dc2626',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', S: '#e2e8f0', R: '#dc2626', Z: '#facc15',
    },
    strips: makeLordZeddFrames(),
  },
  {
    id: 'rita-repulsa',
    name: 'Rita Repulsa',
    team: 'Spriters Resource Villains',
    tagline: 'Empress of Darkness (Asset #577106) — horned lunar headdress & magic staff growth wave',
    themeColor: '#a855f7',
    bgHex: '#ff00ff',
    palette: {
      O: '#18181b', G: '#ca8a04', S: '#fed7aa', Y: '#facc15', C: '#eab308',
    },
    strips: makeRitaRepulsaFrames(),
  },
  {
    id: 'ivan-ooze',
    name: 'Ivan Ooze',
    team: 'Spriters Resource Villains',
    tagline: 'Morphin Movie Villain (Asset #577088) — purple ectoplasm wave & horned crown',
    themeColor: '#9333ea',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', P: '#9333ea', Y: '#facc15', C: '#a855f7',
    },
    strips: makeIvanOozeFrames(),
  },
  {
    id: 'tyrannosaurus-dinozord',
    name: 'Tyrannosaurus Dinozord',
    team: 'Spriters Resource Zords',
    tagline: 'Original Dinozord (Asset #597278) — mechanical T-Rex roar & seismic tail slam',
    themeColor: '#b91c1c',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', R: '#dc2626', W: '#f8fafc', Y: '#facc15', C: '#38bdf8',
    },
    strips: makeDinozordFrames(),
  },

  // --- 7. ANIME & POPULAR SPRITERS LEGENDS (Goku, Doraemon, Tom & Jerry) ---
  {
    id: 'goku',
    name: 'Son Goku',
    team: 'Dragon Ball Z Archive',
    tagline: 'Legendary Saiyan warrior (Spriters Resource Arcade/SNES) — Kamehameha finisher & Super Saiyan aura',
    themeColor: '#ea580c',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', K: '#09090b', S: '#fcd34d', R: '#ea580c', B: '#1d4ed8', Y: '#facc15', C: '#38bdf8',
    },
    strips: makeGokuFrames(),
  },
  {
    id: 'doraemon',
    name: 'Doraemon',
    team: 'Anime Legends Archive',
    tagline: '22nd-century robotic cat (Spriters Resource SNES) — 4D gadget pocket & bamboo copter patrol',
    themeColor: '#0284c7',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', B: '#0284c7', W: '#f8fafc', R: '#ef4444', Y: '#facc15', P: '#cbd5e1',
    },
    strips: makeDoraemonFrames(),
  },
  {
    id: 'tom-cat',
    name: 'Tom Cat',
    team: 'Animation Classics',
    tagline: 'MGM classic cat (Spriters Resource Genesis/SNES) — giant frying pan & mallet build clearing',
    themeColor: '#64748b',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', G: '#64748b', W: '#f8fafc', Y: '#facc15', M: '#334155', P: '#f472b6',
    },
    strips: makeTomFrames(),
  },
  {
    id: 'jerry-mouse',
    name: 'Jerry Mouse',
    team: 'Animation Classics',
    tagline: 'Clever brown mouse (Spriters Resource Genesis/SNES) — cheese wedge trap & dynamite finisher',
    themeColor: '#b45309',
    bgHex: '#ff00ff',
    palette: {
      O: '#0f172a', Y: '#b45309', P: '#f472b6', W: '#f8fafc', S: '#fcd34d',
    },
    strips: makeJerryFrames(),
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

console.log(`Starting compilation of ${HERO_CATALOG.length} hero packs...`)

for (const hero of HERO_CATALOG) {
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
    `✓ [${hero.id}] "${manifest.name}" compiled -> ${manifest.totalIslandsDetected} islands, ${manifest.totalStripsDetected} strips, palette: ${manifest.detectedBgHex.join(',')}`
  )
}

console.log(`\n🎉 Successfully compiled all ${HERO_CATALOG.length} heroes!`)
