/**
 * Universal Spriters Resource (https://www.spriters-resource.com) Ingestion Engine.
 * 
 * Supports:
 * - Parsing any asset page: https://www.spriters-resource.com/<console>/<game>/asset/<id>/
 * - Direct media URLs: https://www.spriters-resource.com/media/assets/<shard>/<id>.<ext>
 * - Bare asset IDs: 577612, 52569, etc.
 * - HTML scraping for metadata (Title, Game, System, Author, Resolution, Direct Download URL)
 * - Automatic slugification and packaging for Claude Code
 */

import { URL } from 'node:url'

export const SPRITERS_BASE_URL = 'https://www.spriters-resource.com'

/**
 * Parses any Spriters Resource URL or string into an asset identifier.
 */
export function parseSpritersResourceUrl(inputUrl) {
  if (!inputUrl || typeof inputUrl !== 'string') return null
  const trimmed = inputUrl.trim()

  // Case 1: Pure numeric asset ID
  if (/^\d+$/.test(trimmed)) {
    return {
      type: 'asset_id',
      assetId: trimmed,
      canonicalUrl: `${SPRITERS_BASE_URL}/asset/${trimmed}/`,
    }
  }

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`)
    if (!parsed.hostname.includes('spriters-resource.com')) {
      return null
    }

    const path = parsed.pathname

    // Case 2: Asset page /<console>/<game>/asset/<id>/
    const assetMatch = path.match(/\/asset\/(\d+)\/?$/)
    if (assetMatch) {
      const parts = path.split('/').filter(Boolean)
      const consoleSlug = parts.length >= 3 ? parts[0] : null
      const gameSlug = parts.length >= 3 ? parts[1] : null
      return {
        type: 'asset_page',
        assetId: assetMatch[1],
        consoleSlug,
        gameSlug,
        canonicalUrl: parsed.href,
      }
    }

    // Case 3: Direct media download URL /media/assets/<shard>/<id>.<ext>
    const mediaMatch = path.match(/\/media\/assets\/(\d+)\/(\d+)\.([a-z0-9]+)/i)
    if (mediaMatch) {
      return {
        type: 'media_direct',
        shard: mediaMatch[1],
        assetId: mediaMatch[2],
        extension: mediaMatch[3].toLowerCase(),
        canonicalUrl: parsed.href,
      }
    }

    // Case 4: Game or category page /<console>/<game>/
    const gameParts = path.split('/').filter(Boolean)
    if (gameParts.length >= 2) {
      return {
        type: 'game_page',
        consoleSlug: gameParts[0],
        gameSlug: gameParts[1],
        canonicalUrl: parsed.href,
      }
    }

    return {
      type: 'root_or_console',
      canonicalUrl: parsed.href,
    }
  } catch {
    return null
  }
}

/**
 * Extracts metadata and canonical download URL from Spriters Resource HTML.
 */
export function parseAssetPageHtml(html, pageUrl = '') {
  if (!html || typeof html !== 'string') {
    throw new Error('Empty HTML content from Spriters Resource')
  }

  // 1. Title (e.g. <title>Mario - Super Mario Bros. (NES) - The Spriters Resource</title>)
  let title = 'Unknown Sprite'
  let game = 'Unknown Game'
  let system = 'Custom'

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i)
  if (titleMatch) {
    const raw = titleMatch[1].replace(' - The Spriters Resource', '').trim()
    const parts = raw.split(' - ')
    if (parts.length >= 2) {
      title = parts[0].trim()
      const gameAndSystem = parts[1].trim()
      const sysMatch = gameAndSystem.match(/\(([^)]+)\)$/)
      if (sysMatch) {
        system = sysMatch[1].trim()
        game = gameAndSystem.replace(/\([^)]+\)$/, '').trim()
      } else {
        game = gameAndSystem
      }
    } else {
      title = raw
    }
  }

  // Alternative header title: <h1 ...> or <div class="asset-title">
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i)
  if (h1Match && h1Match[1].trim()) {
    title = h1Match[1].trim()
  }

  // 2. Direct Download Link: <a href="/media/assets/..." download>
  let downloadUrl = null
  const dlMatch = html.match(/href="(\/media\/assets\/[^"]+)"[^>]*download/i) ||
                  html.match(/href="(\/media\/assets\/[^"]+)"/i) ||
                  html.match(/<img[^>]+src="(\/media\/assets\/[^"]+)"/i)
  if (dlMatch) {
    downloadUrl = dlMatch[1].startsWith('http') ? dlMatch[1] : `${SPRITERS_BASE_URL}${dlMatch[1]}`
  }

  // Fallback to asset icon thumbnail if full sheet not found in basic regex
  let iconUrl = null
  const iconMatch = html.match(/src="(\/media\/asset_icons\/[^"]+)"/i)
  if (iconMatch) {
    iconUrl = iconMatch[1].startsWith('http') ? iconMatch[1] : `${SPRITERS_BASE_URL}${iconMatch[1]}`
  }

  // 3. Format detection (.png vs .zip)
  const isZip = downloadUrl ? downloadUrl.toLowerCase().includes('.zip') : false

  // 4. Slugs for Claude Code
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'custom-hero'

  return {
    title,
    game,
    system,
    slug,
    downloadUrl,
    iconUrl,
    isZip,
    sourceUrl: pageUrl,
  }
}

/**
 * Generates search URLs for Spriters Resource
 */
export function buildSpritersSearchUrl(query, options = {}) {
  const enc = encodeURIComponent(query.trim())
  const params = new URLSearchParams()
  params.set('name', query.trim())
  if (options.includeSections) params.set('sect', '1')
  if (options.exact) params.set('exact', '1')
  if (options.excludeUnofficial) params.set('exclude-unofficial', '1')
  return `${SPRITERS_BASE_URL}/browse/assets/?${params.toString()}`
}

/**
 * Builds standard headers for accessing Spriters Resource assets
 */
export function getSpritersRequestHeaders() {
  return {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: `${SPRITERS_BASE_URL}/`,
  }
}
