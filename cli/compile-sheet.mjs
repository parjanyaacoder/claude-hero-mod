#!/usr/bin/env node

import { readFileSync } from 'node:fs'
import { resolve, basename, extname, join } from 'node:path'
import { homedir } from 'node:os'
import { decodePng } from '../src/compiler/png.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'

function parseArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]
    if (tok.startsWith('--')) {
      const key = tok.slice(2)
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true
      args[key] = val
    } else {
      args._.push(tok)
    }
  }
  return args
}

const args = parseArgs(process.argv.slice(2))
const sheetPath = args._[0]

if (!sheetPath || args.help) {
  console.log(`Usage:
  node cli/compile-sheet.mjs <sprite-sheet.png> [options]

Options:
  --id <slug>          Hero ID slug (default: filename)
  --name <display>     Hero display name
  --color <hex>        Accent hex color (default: #ef4444)
  --bg <hex1,hex2>     Optional explicit chroma-key background color(s)
  --out <dir>          Output pack directory (default: ~/.claude-heroes/packs/<id>)
`)
  process.exit(sheetPath ? 0 : 1)
}

const absSheet = resolve(sheetPath)
const rawSlug = basename(absSheet, extname(absSheet))
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')

const id = String(args.id || rawSlug || 'custom-hero')
const name = String(
  args.name ||
    id
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')
)
const themeColor = String(args.color || '#ef4444')
const outDir = args.out
  ? resolve(String(args.out))
  : join(homedir(), '.claude-heroes', 'packs', id)
const bgColors = args.bg ? String(args.bg).split(',').map(s => s.trim()) : []

const decoded = decodePng(readFileSync(absSheet))
const manifest = compileSheetToHeroPack({
  id,
  name,
  themeColor,
  tagline: `Imported from ${basename(absSheet)}`,
  sheetWidth: decoded.width,
  sheetHeight: decoded.height,
  sheetRgba: decoded.data,
  outputDir: outDir,
  slicerOptions: { bgColors },
})

console.log(`✓ Compiled "${manifest.name}" (${manifest.id})`)
console.log(`  Sheet: ${decoded.width}x${decoded.height} (removed bg: ${manifest.detectedBgHex.join(', ') || 'alpha'})`)
console.log(`  Detected: ${manifest.totalIslandsDetected} sprites across ${manifest.totalStripsDetected} animation strips`)
console.log(`  Canvas: ${manifest.canvasWidth}x${manifest.canvasHeight} (foot-anchored)`)
console.log(`  Output: ${outDir}`)
