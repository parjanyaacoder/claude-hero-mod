import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  parseSpritersResourceUrl,
  parseAssetPageHtml,
  buildSpritersSearchUrl,
} from '../src/compiler/spriters-resource.mjs'

test('parseSpritersResourceUrl parses all Spriters Resource URL formats', () => {
  // 1. Full asset page URL
  const res1 = parseSpritersResourceUrl('https://www.spriters-resource.com/nes/supermariobros/asset/52569/')
  assert.equal(res1.type, 'asset_page')
  assert.equal(res1.assetId, '52569')
  assert.equal(res1.consoleSlug, 'nes')
  assert.equal(res1.gameSlug, 'supermariobros')

  // 2. Custom edited asset page URL (Deka Red #577612)
  const res2 = parseSpritersResourceUrl('https://www.spriters-resource.com/custom_edited/powerrangerssupersentaicustoms/asset/577612/')
  assert.equal(res2.type, 'asset_page')
  assert.equal(res2.assetId, '577612')
  assert.equal(res2.consoleSlug, 'custom_edited')
  assert.equal(res2.gameSlug, 'powerrangerssupersentaicustoms')

  // 3. Direct media URL
  const res3 = parseSpritersResourceUrl('https://www.spriters-resource.com/media/assets/49/52569.png?updated=1764007432')
  assert.equal(res3.type, 'media_direct')
  assert.equal(res3.assetId, '52569')
  assert.equal(res3.shard, '49')
  assert.equal(res3.extension, 'png')

  // 4. Bare numeric asset ID
  const res4 = parseSpritersResourceUrl('577612')
  assert.equal(res4.type, 'asset_id')
  assert.equal(res4.assetId, '577612')

  // 5. Invalid URL
  assert.equal(parseSpritersResourceUrl('https://google.com/search'), null)
})

test('parseAssetPageHtml extracts title, system, game, and direct download link', () => {
  const sampleHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Mario - Super Mario Bros. (NES) - The Spriters Resource</title>
      </head>
      <body>
        <div class="main-content">
          <a href="/media/assets/49/52569.png" download class="button">Download this Sheet</a>
          <img src="/media/asset_icons/49/52569.png" />
        </div>
      </body>
    </html>
  `
  const meta = parseAssetPageHtml(sampleHtml, 'https://www.spriters-resource.com/nes/supermariobros/asset/52569/')
  assert.equal(meta.title, 'Mario')
  assert.equal(meta.game, 'Super Mario Bros.')
  assert.equal(meta.system, 'NES')
  assert.equal(meta.slug, 'mario')
  assert.equal(meta.downloadUrl, 'https://www.spriters-resource.com/media/assets/49/52569.png')
  assert.equal(meta.isZip, false)
})

test('buildSpritersSearchUrl formats query parameters correctly', () => {
  const url = buildSpritersSearchUrl('mega man', { includeSections: true, exact: true })
  assert.ok(url.includes('name=mega+man') || url.includes('name=mega%20man'))
  assert.ok(url.includes('sect=1'))
  assert.ok(url.includes('exact=1'))
})
