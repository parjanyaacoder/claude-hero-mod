#!/usr/bin/env node

/**
 * Universal Spriters Resource CLI Importer for Claude Hero Mod
 * 
 * Usage:
 *   node cli/spriters-fetch.mjs <url-or-id> [--id <slug>] [--name <name>] [--install]
 * 
 * Examples:
 *   node cli/spriters-fetch.mjs https://www.spriters-resource.com/nes/supermariobros/asset/52569/
 *   node cli/spriters-fetch.mjs 577612 --name "Deka Red"
 *   node cli/spriters-fetch.mjs https://www.spriters-resource.com/genesis/sonicthehedgehog/asset/123/
 */

import { writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import {
  parseSpritersResourceUrl,
  parseAssetPageHtml,
  getSpritersRequestHeaders,
  SPRITERS_BASE_URL,
} from '../src/compiler/spriters-resource.mjs'
import { decodePng } from '../src/compiler/png.mjs'
import { compileSheetToHeroPack } from '../src/compiler/pack-builder.mjs'

async function fetchBuffer(url) {
  const res = await fetch(url, { headers: getSpritersRequestHeaders() })
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`)
  const arr = await res.arrayBuffer()
  return Buffer.from(arr)
}

async function fetchText(url) {
  const res = await fetch(url, { headers: getSpritersRequestHeaders() })
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`)
  return await res.text()
}

async function main() {
  const args = process.argv.slice(2)
  const input = args.find(a => !a.startsWith('--'))

  if (!input || args.includes('--help') || args.includes('-h')) {
    console.log(`
🦸 Claude Hero Mod — Spriters Resource Universal Importer

Usage:
  node cli/spriters-fetch.mjs <url-or-asset-id> [options]

Options:
  --id <slug>       Custom hero identifier (default: auto-slugified title)
  --name <title>    Display name in Claude Code HUD
  --theme <hex>     Accent color in HUD (e.g. #ef4444)
  --install         Install directly to ~/.claude-heroes/packs/
  --out <dir>       Custom output directory

Supported inputs:
  - Full Asset URL: https://www.spriters-resource.com/<console>/<game>/asset/<id>/
  - Direct Media:   https://www.spriters-resource.com/media/assets/<shard>/<id>.png
  - Numeric ID:     577612 (Deka Red), 52569 (Mario), etc.
`)
    process.exit(0)
  }

  const parsed = parseSpritersResourceUrl(input)
  if (!parsed) {
    console.error(`❌ Error: Could not parse "${input}" as a Spriters Resource URL or asset ID.`)
    process.exit(1)
  }

  console.log(`\n🔍 Connecting to The Spriters Resource (${parsed.canonicalUrl})...`)

  let metadata = null
  let downloadUrl = null

  if (parsed.type === 'media_direct') {
    downloadUrl = parsed.canonicalUrl
    metadata = {
      title: `Spriters Asset #${parsed.assetId}`,
      game: 'Spriters Resource',
      system: 'Custom',
      slug: `spriters-${parsed.assetId}`,
      downloadUrl,
    }
  } else {
    try {
      const pageHtml = await fetchText(parsed.canonicalUrl)
      metadata = parseAssetPageHtml(pageHtml, parsed.canonicalUrl)
      downloadUrl = metadata.downloadUrl
    } catch (err) {
      console.warn(`⚠️ Warning: Direct HTML fetch failed (${err.message}).`)
      console.log(`Tip: If Cloudflare is active, you can download the PNG in your browser and run:`)
      console.log(`  node cli/compile-sheet.mjs /path/to/downloaded-sheet.png --id <id> --name "<name>"`)
      process.exit(1)
    }
  }

  if (!downloadUrl) {
    console.error(`❌ Could not locate a direct image download URL on asset page.`)
    process.exit(1)
  }

  console.log(`✓ Located sheet: "${metadata.title}" [${metadata.game} (${metadata.system})]`)
  console.log(`⬇️ Downloading asset from ${downloadUrl}...`)

  const buf = await fetchBuffer(downloadUrl)
  console.log(`✓ Downloaded ${buf.length} bytes. Decoding PNG...`)

  const decoded = decodePng(buf)

  // Options override
  const idFlag = args.find(a => a.startsWith('--id='))?.split('=')[1] ||
                 (args.indexOf('--id') >= 0 ? args[args.indexOf('--id') + 1] : null)
  const nameFlag = args.find(a => a.startsWith('--name='))?.split('=')[1] ||
                   (args.indexOf('--name') >= 0 ? args[args.indexOf('--name') + 1] : null)
  const themeFlag = args.find(a => a.startsWith('--theme='))?.split('=')[1] ||
                    (args.indexOf('--theme') >= 0 ? args[args.indexOf('--theme') + 1] : null)

  const heroId = idFlag || metadata.slug
  const heroName = nameFlag || metadata.title
  const themeColor = themeFlag || '#38bdf8'

  const outDir = join(homedir(), '.claude-heroes', 'packs', heroId)
  mkdirSync(outDir, { recursive: true })

  console.log(`⚡ Slicing islands and compiling pack into ${outDir}...`)

  const manifest = compileSheetToHeroPack({
    id: heroId,
    name: heroName,
    tagline: `Imported from The Spriters Resource: ${metadata.game} (${metadata.system})`,
    themeColor,
    sheetWidth: decoded.width,
    sheetHeight: decoded.height,
    sheetRgba: decoded.data,
    outputDir: outDir,
  })

  console.log(`\n🎉 Success! Compiled "${manifest.name}" from The Spriters Resource!`)
  console.log(`   - Detected: ${manifest.totalIslandsDetected} sprite islands across ${manifest.totalStripsDetected} strips`)
  console.log(`   - Pack: ${outDir}`)
  console.log(`\nTo activate in Claude Code, run:`)
  console.log(`   /hero ${heroId}`)
}

main().catch(err => {
  console.error(`❌ Fatal: ${err.message}`)
  process.exit(1)
})
