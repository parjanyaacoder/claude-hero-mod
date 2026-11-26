import { inflateSync, deflateSync } from 'node:zlib'

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

// Precompute CRC32 table for writing valid PNG chunks
const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function paethPredictor(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

/**
 * Decodes a PNG buffer (8-bit RGBA, RGB, Indexed Palette 1/2/4/8-bit, Grayscale, Grayscale+Alpha)
 * into a flat Uint8Array of RGBA pixels (length = width * height * 4).
 */
export function decodePng(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature')
  }

  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  let interlace = 0
  let palette = null
  let trns = null
  const idatChunks = []

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset)
    const type = buf.toString('ascii', offset + 4, offset + 8)
    const dataStart = offset + 8
    const dataEnd = dataStart + length
    if (dataEnd > buf.length) break
    const chunk = buf.subarray(dataStart, dataEnd)

    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0)
      height = chunk.readUInt32BE(4)
      bitDepth = chunk[8]
      colorType = chunk[9]
      interlace = chunk[12]
      if (interlace !== 0) {
        throw new Error('Interlaced Adam7 PNGs are not supported yet; re-save as non-interlaced PNG.')
      }
    } else if (type === 'PLTE') {
      palette = chunk
    } else if (type === 'tRNS') {
      trns = chunk
    } else if (type === 'IDAT') {
      idatChunks.push(chunk)
    } else if (type === 'IEND') {
      break
    }

    offset = dataEnd + 4 // skip CRC
  }

  if (!width || !height) {
    throw new Error('Missing IHDR dimensions in PNG')
  }

  const compressed = Buffer.concat(idatChunks)
  const raw = inflateSync(compressed)

  const channelsMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }
  const channels = channelsMap[colorType]
  if (!channels) {
    throw new Error(`Unsupported PNG colorType: ${colorType}`)
  }

  const bitsPerPixel = channels * bitDepth
  const filterBpp = Math.max(1, Math.ceil(bitsPerPixel / 8))
  const stride = Math.ceil((width * bitsPerPixel) / 8)

  const recon = new Uint8Array(height * stride)
  let inPos = 0

  for (let y = 0; y < height; y++) {
    const filterType = raw[inPos++]
    const rowOffset = y * stride
    const prevRowOffset = (y - 1) * stride

    for (let x = 0; x < stride; x++) {
      const byte = raw[inPos++]
      const a = x >= filterBpp ? recon[rowOffset + x - filterBpp] : 0
      const b = y > 0 ? recon[prevRowOffset + x] : 0
      const c = y > 0 && x >= filterBpp ? recon[prevRowOffset + x - filterBpp] : 0

      let val = byte
      if (filterType === 1) val = (byte + a) & 0xff
      else if (filterType === 2) val = (byte + b) & 0xff
      else if (filterType === 3) val = (byte + ((a + b) >> 1)) & 0xff
      else if (filterType === 4) val = (byte + paethPredictor(a, b, c)) & 0xff

      recon[rowOffset + x] = val
    }
  }

  const rgba = new Uint8Array(width * height * 4)

  for (let y = 0; y < height; y++) {
    const rowStart = y * stride
    for (let x = 0; x < width; x++) {
      const outIdx = (y * width + x) * 4

      if (colorType === 6 && bitDepth === 8) {
        const i = rowStart + x * 4
        rgba[outIdx] = recon[i]
        rgba[outIdx + 1] = recon[i + 1]
        rgba[outIdx + 2] = recon[i + 2]
        rgba[outIdx + 3] = recon[i + 3]
      } else if (colorType === 2 && bitDepth === 8) {
        const i = rowStart + x * 3
        const r = recon[i]
        const g = recon[i + 1]
        const b = recon[i + 2]
        let a = 255
        if (trns && trns.length >= 6) {
          const tr = trns.readUInt16BE(0) & 0xff
          const tg = trns.readUInt16BE(2) & 0xff
          const tb = trns.readUInt16BE(4) & 0xff
          if (r === tr && g === tg && b === tb) a = 0
        }
        rgba[outIdx] = r
        rgba[outIdx + 1] = g
        rgba[outIdx + 2] = b
        rgba[outIdx + 3] = a
      } else if (colorType === 3) {
        if (!palette) throw new Error('Indexed PNG missing PLTE chunk')
        let palIdx = 0
        if (bitDepth === 8) {
          palIdx = recon[rowStart + x]
        } else {
          const pixelsPerByte = 8 / bitDepth
          const byteIdx = rowStart + Math.floor(x / pixelsPerByte)
          const shift = (pixelsPerByte - 1 - (x % pixelsPerByte)) * bitDepth
          const mask = (1 << bitDepth) - 1
          palIdx = (recon[byteIdx] >> shift) & mask
        }
        rgba[outIdx] = palette[palIdx * 3] ?? 0
        rgba[outIdx + 1] = palette[palIdx * 3 + 1] ?? 0
        rgba[outIdx + 2] = palette[palIdx * 3 + 2] ?? 0
        rgba[outIdx + 3] = trns && palIdx < trns.length ? trns[palIdx] : 255
      } else if (colorType === 0 && bitDepth === 8) {
        const v = recon[rowStart + x]
        rgba[outIdx] = v
        rgba[outIdx + 1] = v
        rgba[outIdx + 2] = v
        rgba[outIdx + 3] = trns && trns.length >= 2 && v === (trns.readUInt16BE(0) & 0xff) ? 0 : 255
      } else if (colorType === 4 && bitDepth === 8) {
        const i = rowStart + x * 2
        const v = recon[i]
        rgba[outIdx] = v
        rgba[outIdx + 1] = v
        rgba[outIdx + 2] = v
        rgba[outIdx + 3] = recon[i + 1]
      } else {
        throw new Error(`Unsupported PNG bitDepth=${bitDepth} with colorType=${colorType}`)
      }
    }
  }

  return { width, height, data: rgba }
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcInput = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

/**
 * Encodes a flat RGBA Uint8Array (width * height * 4) into a lossless PNG Buffer.
 */
export function encodePng(width, height, rgbaData) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const rowStride = width * 4 + 1
  const raw = Buffer.alloc(height * rowStride)
  for (let y = 0; y < height; y++) {
    const outRow = y * rowStride
    raw[outRow] = 0 // Filter: None
    const srcStart = y * width * 4
    for (let i = 0; i < width * 4; i++) {
      raw[outRow + 1 + i] = rgbaData[srcStart + i]
    }
  }

  const compressed = deflateSync(raw, { level: 6 })

  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

/**
 * Nearest-neighbor integer upscaling for crisp retro pixel art in terminals.
 */
export function upscaleNearest(width, height, rgbaData, scale = 2) {
  if (scale <= 1) return { width, height, data: new Uint8Array(rgbaData) }
  const outW = width * scale
  const outH = height * scale
  const out = new Uint8Array(outW * outH * 4)

  for (let y = 0; y < outH; y++) {
    const srcY = Math.floor(y / scale)
    for (let x = 0; x < outW; x++) {
      const srcX = Math.floor(x / scale)
      const sIdx = (srcY * width + srcX) * 4
      const dIdx = (y * outW + x) * 4
      out[dIdx] = rgbaData[sIdx]
      out[dIdx + 1] = rgbaData[sIdx + 1]
      out[dIdx + 2] = rgbaData[sIdx + 2]
      out[dIdx + 3] = rgbaData[sIdx + 3]
    }
  }

  return { width: outW, height: outH, data: out }
}
