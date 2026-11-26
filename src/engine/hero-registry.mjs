import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { decodePng } from '../compiler/png.mjs'
import { compileSheetToHeroPack } from '../compiler/pack-builder.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const PLUGIN_ROOT = resolve(__dirname, '..', '..')
export const BUILTIN_PACKS_DIR = join(PLUGIN_ROOT, 'packs')
export const USER_PACKS_DIR = join(homedir(), '.claude-heroes', 'packs')

const packCache = new Map()

function scanPacksDir(baseDir, source) {
  const results = []
  if (!existsSync(baseDir)) return results
  for (const entry of readdirSync(baseDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const packDir = join(baseDir, entry.name)
    const manifestPath = join(packDir, 'manifest.json')
    if (!existsSync(manifestPath)) continue
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
      results.push({
        id: manifest.id || entry.name,
        packDir,
        source,
        manifest,
      })
    } catch {}
  }
  return results
}

export function loadAllHeroPacks(forceReload = false) {
  if (packCache.size > 0 && !forceReload) {
    return packCache
  }
  packCache.clear()
  // Built-in starters first, then user-imported packs override if same ID
  for (const item of scanPacksDir(BUILTIN_PACKS_DIR, 'builtin')) {
    packCache.set(item.id, item)
  }
  for (const item of scanPacksDir(USER_PACKS_DIR, 'custom')) {
    packCache.set(item.id, item)
  }
  return packCache
}

export function getHeroPack(heroId) {
  const packs = loadAllHeroPacks()
  return packs.get(heroId) || packs.get('crimson-ranger') || [...packs.values()][0] || null
}

export function listHeroPacks() {
  const packs = loadAllHeroPacks(true)
  return [...packs.values()].map(p => ({
    id: p.id,
    name: p.manifest.name,
    tagline: p.manifest.tagline,
    themeColor: p.manifest.themeColor,
    source: p.source,
    canvas: `${p.manifest.canvasWidth}x${p.manifest.canvasHeight}`,
  }))
}

/**
 * Imports any PNG sprite sheet (e.g. downloaded from Spriters Resource) directly into ~/.claude-heroes/packs/<id>
 */
export function importSpriteSheetFile(filePath, opts = {}) {
  const absPath = resolve(filePath)
  if (!existsSync(absPath)) {
    throw new Error(`Sprite sheet not found: ${absPath}`)
  }
  const rawName = (opts.name || absPath.split('/').pop().replace(/\.png$/i, ''))
    .trim()
  const id = (
    opts.id ||
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  ) || 'custom-hero'

  const displayName =
    opts.name ||
    id
      .split('-')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')

  const outDir = opts.outputDir || join(USER_PACKS_DIR, id)
  const decoded = decodePng(readFileSync(absPath))
  const manifest = compileSheetToHeroPack({
    id,
    name: displayName,
    themeColor: opts.themeColor || '#38bdf8',
    tagline: `Imported sprite sheet (${decoded.width}x${decoded.height})`,
    sheetWidth: decoded.width,
    sheetHeight: decoded.height,
    sheetRgba: decoded.data,
    outputDir: outDir,
    slicerOptions: opts.slicerOptions || {},
  })

  loadAllHeroPacks(true)
  return { id, outDir, manifest }
}
