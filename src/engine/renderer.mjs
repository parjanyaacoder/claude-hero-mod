import { join } from 'node:path'
import { hexToRgb } from '../compiler/slicer.mjs'
import { xpForNextLevel } from './state-machine.mjs'

function ansiFg(hex) {
  if (!hex) return ''
  const [r, g, b] = hexToRgb(hex)
  return `\x1b[38;2;${r};${g};${b}m`
}

function ansiBg(hex) {
  if (!hex) return ''
  const [r, g, b] = hexToRgb(hex)
  return `\x1b[48;2;${r};${g};${b}m`
}

const ANSI_RESET = '\x1b[0m'

export function pickFrameData(pack, stateName, frameIndex, facing = 'right') {
  if (!pack?.manifest?.states) return null
  const stObj =
    pack.manifest.states[stateName] ||
    pack.manifest.states.idle ||
    Object.values(pack.manifest.states)[0]
  if (!stObj || !stObj.frames?.length) return null

  const frame = stObj.frames[frameIndex % stObj.frames.length]
  const isLeft = facing === 'left'
  return {
    pngPath: join(pack.packDir, isLeft ? frame.pngLeft : frame.pngRight),
    svg: isLeft ? frame.svgLeft : frame.svgRight,
    halfBlocks: isLeft ? frame.halfBlocksLeft : frame.halfBlocksRight,
    canvasWidth: pack.manifest.canvasWidth,
    canvasHeight: pack.manifest.canvasHeight,
  }
}

function buildXpBar(xp, level, width = 8) {
  const needed = xpForNextLevel(level)
  const filled = Math.min(width, Math.max(0, Math.round((xp / needed) * width)))
  return '█'.repeat(filled) + '░'.repeat(width - filled)
}

/**
 * Renders the Claude Code `AbovePrompt` UI tree using `$.ui.resolve(e)`!
 * Adapts gracefully across:
 *   1. Terminal with `Image` protocol support (Ghostty / Kitty / iTerm2)
 *   2. Claude Code Desktop with `Svg` vector support
 *   3. Universal `Box` + `Text` 24-bit Unicode half-blocks (`▀`)
 */
export function renderAbovePromptBand($, e, companionState, getPackById) {
  if (companionState.muted) return null
  const ui = $.ui?.resolve ? $.ui.resolve(e) : null
  if (!ui || !ui.Box || !ui.Text) return null

  const { Box, Text, Image, Svg } = ui
  const mainPack = getPackById(companionState.heroId)
  if (!mainPack) return null

  const mainFrame = pickFrameData(
    mainPack,
    companionState.state,
    companionState.frameIndex,
    companionState.facing
  )
  if (!mainFrame) return null

  const padLeftCols = Math.max(0, Math.min(48, companionState.x))
  const hudText = `${mainPack.manifest.name} Lv.${companionState.level} [${buildXpBar(companionState.xp, companionState.level)}] ${companionState.state.toUpperCase()}`
  const bubbleText = companionState.bubble ? `  💬 ${companionState.bubble}` : ''
  const squadSummary =
    companionState.squad.length > 0
      ? `  🦸 Squad (${companionState.squad.length}): ${companionState.squad.map(s => s.label).join(', ')}`
      : ''

  // Surface 1: Terminal Image protocol (Kitty / Ghostty / iTerm2)
  if (e?.surface === 'terminal' && typeof Image === 'function') {
    const actorNodes = [
      Box(
        { key: 'main-hero', marginLeft: padLeftCols, flexDirection: 'row', alignItems: 'center' },
        Image({
          src: mainFrame.pngPath,
          width: 6,
          height: 3,
          alt: mainPack.manifest.name,
        })
      ),
    ]

    for (const mate of companionState.squad) {
      const mPack = getPackById(mate.heroId)
      const mFrame = mPack ? pickFrameData(mPack, mate.state, mate.frameIndex, mate.facing) : null
      if (mFrame) {
        actorNodes.push(
          Box(
            { key: mate.subagentId, marginLeft: 2 },
            Image({ src: mFrame.pngPath, width: 5, height: 3, alt: mate.label })
          )
        )
      }
    }

    return Box(
      { flexDirection: 'column' },
      Box({ flexDirection: 'row', alignItems: 'flex-end' }, ...actorNodes),
      Box(
        { flexDirection: 'row' },
        Text({ color: mainPack.manifest.themeColor || '#ef4444', bold: true }, `⚡ ${hudText}`),
        bubbleText ? Text({ color: '#e2e8f0' }, bubbleText) : null,
        squadSummary ? Text({ color: '#38bdf8' }, squadSummary) : null
      )
    )
  }

  // Surface 2: Claude Desktop App (`Svg` supported)
  if (typeof Svg === 'function' && e?.surface !== 'terminal') {
    const svgNodes = [
      Box(
        { key: 'main-svg', marginLeft: padLeftCols * 6 },
        Svg({ svg: mainFrame.svg, width: 48, height: 36 })
      ),
    ]
    for (const mate of companionState.squad) {
      const mPack = getPackById(mate.heroId)
      const mFrame = mPack ? pickFrameData(mPack, mate.state, mate.frameIndex, mate.facing) : null
      if (mFrame) {
        svgNodes.push(
          Box({ key: mate.subagentId, marginLeft: 12 }, Svg({ svg: mFrame.svg, width: 42, height: 32 }))
        )
      }
    }
    return Box(
      { flexDirection: 'column' },
      Box({ flexDirection: 'row', alignItems: 'flex-end' }, ...svgNodes),
      Box(
        { flexDirection: 'row' },
        Text({ color: mainPack.manifest.themeColor || '#ef4444', bold: true }, `⚡ ${hudText}`),
        bubbleText ? Text({ color: '#e2e8f0' }, bubbleText) : null,
        squadSummary ? Text({ color: '#38bdf8' }, squadSummary) : null
      )
    )
  }

  // Surface 3: Universal Truecolor Unicode Half-Block (`▀`) via Box + Text!
  const renderHalfBlockActor = (hbRows, keyPrefix) =>
    Box(
      { key: keyPrefix, flexDirection: 'column' },
      ...hbRows.map((spans, rIdx) =>
        Box(
          { key: `${keyPrefix}_r${rIdx}`, flexDirection: 'row' },
          ...spans.map((sp, sIdx) => {
            const props = { key: `${keyPrefix}_${rIdx}_${sIdx}` }
            if (sp.fg) props.color = sp.fg
            if (sp.bg) props.backgroundColor = sp.bg
            return Text(props, sp.text)
          })
        )
      )
    )

  const rowActors = [
    Box(
      { key: 'hb-main-wrap', flexDirection: 'row' },
      padLeftCols > 0 ? Text({}, ' '.repeat(padLeftCols)) : null,
      renderHalfBlockActor(mainFrame.halfBlocks, 'hb-main')
    ),
  ]

  for (const mate of companionState.squad) {
    const mPack = getPackById(mate.heroId)
    const mFrame = mPack ? pickFrameData(mPack, mate.state, mate.frameIndex, mate.facing) : null
    if (mFrame) {
      rowActors.push(
        Box(
          { key: `wrap-${mate.subagentId}`, flexDirection: 'row' },
          Text({}, '  '),
          renderHalfBlockActor(mFrame.halfBlocks, mate.subagentId)
        )
      )
    }
  }

  return Box(
    { flexDirection: 'column' },
    Box({ flexDirection: 'row', alignItems: 'flex-end' }, ...rowActors),
    Box(
      { flexDirection: 'row' },
      Text({ color: mainPack.manifest.themeColor || '#ef4444', bold: true }, `⚡ ${hudText}`),
      bubbleText ? Text({ color: '#e2e8f0' }, bubbleText) : null,
      squadSummary ? Text({ color: '#38bdf8' }, squadSummary) : null
    )
  )
}

/**
 * Renders a complete Truecolor ANSI terminal strip string (used by `npm run demo` and `/hero status`)!
 */
export function renderAnsiStrip(companionState, getPackById) {
  const mainPack = getPackById(companionState.heroId)
  if (!mainPack) return ''
  const mainFrame = pickFrameData(
    mainPack,
    companionState.state,
    companionState.frameIndex,
    companionState.facing
  )
  if (!mainFrame) return ''

  const actors = [
    {
      offsetCols: Math.max(0, Math.min(36, companionState.x)),
      rows: mainFrame.halfBlocks,
    },
  ]

  for (const mate of companionState.squad) {
    const mPack = getPackById(mate.heroId)
    const mFrame = mPack ? pickFrameData(mPack, mate.state, mate.frameIndex, mate.facing) : null
    if (mFrame) {
      actors.push({
        offsetCols: 2,
        rows: mFrame.halfBlocks,
      })
    }
  }

  const maxRows = Math.max(...actors.map(a => a.rows.length))
  const lines = []

  for (let r = 0; r < maxRows; r++) {
    let line = ''
    for (const actor of actors) {
      line += ' '.repeat(actor.offsetCols)
      const rowOffset = maxRows - actor.rows.length
      if (r < rowOffset) {
        const blankWidth = actor.rows[0]?.reduce((s, sp) => s + sp.text.length, 0) || 24
        line += ' '.repeat(blankWidth)
      } else {
        const spans = actor.rows[r - rowOffset]
        for (const sp of spans) {
          if (!sp.fg && !sp.bg) {
            line += sp.text
          } else {
            line += `${ansiFg(sp.fg)}${ansiBg(sp.bg)}${sp.text}${ANSI_RESET}`
          }
        }
      }
    }
    lines.push(line)
  }

  const accent = ansiFg(mainPack.manifest.themeColor || '#ef4444')
  const xpBar = buildXpBar(companionState.xp, companionState.level)
  const bubble = companionState.bubble ? `  \x1b[97m💬 ${companionState.bubble}${ANSI_RESET}` : ''
  const squadTxt =
    companionState.squad.length > 0
      ? `  \x1b[38;2;56;189;248m🦸 Squad [${companionState.squad.map(s => s.label).join(' + ')}]${ANSI_RESET}`
      : ''

  lines.push(
    `\x1b[90m${'─'.repeat(74)}${ANSI_RESET}`,
    `${accent}⚡ ${mainPack.manifest.name}${ANSI_RESET} \x1b[93mLv.${companionState.level}\x1b[0m [${xpBar}] \x1b[90m(${companionState.state.toUpperCase()})${ANSI_RESET}${bubble}${squadTxt}`
  )

  return lines.join('\n')
}
