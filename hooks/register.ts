import type { EngineInterface, Register } from 'claude-code'

import {
  getHeroPack,
  listHeroPacks,
  importSpriteSheetFile,
} from '../src/engine/hero-registry.mjs'
import {
  createCompanionState,
  dispatchCompanionEvent,
  completeSubagentSquadmate,
  stepCompanionTick,
  xpForNextLevel,
} from '../src/engine/state-machine.mjs'
import { renderAbovePromptBand, renderAnsiStrip } from '../src/engine/renderer.mjs'

const STORE_HERO_KEY = 'active_hero_id'
const STORE_XP_KEY = 'hero_xp'
const STORE_LEVEL_KEY = 'hero_level'
const STORE_MUTED_KEY = 'hero_muted'
const TICK_INTERVAL_MS = 240
const LONG_REASONING_MS = 8000

const companion = createCompanionState('crimson-ranger', 38)
let tickTimer: { cancel: () => void } | null = null
let ponderTimer: { cancel: () => void } | null = null

function getFrameCount(heroId: string, stateName: string): number {
  const pack = getHeroPack(heroId)
  return pack?.manifest?.states?.[stateName]?.frameCount ?? 2
}

function invalidateBand($: EngineInterface): void {
  try {
    if (typeof ($.ui as any)?.invalidate === 'function') {
      ;($.ui as any).invalidate()
    }
  } catch {}
}

function startTicker($: EngineInterface): void {
  stopTicker()
  const scheduleNext = () => {
    if (typeof $.clock?.after !== 'function') return
    tickTimer = $.clock.after(TICK_INTERVAL_MS, () => {
      const changed = stepCompanionTick(companion, getFrameCount)
      if (changed && !companion.muted) {
        invalidateBand($)
      }
      scheduleNext()
    })
  }
  scheduleNext()
}

function stopTicker(): void {
  tickTimer?.cancel()
  tickTimer = null
}

function cancelPonder(): void {
  ponderTimer?.cancel()
  ponderTimer = null
}

async function persistStats($: EngineInterface): Promise<void> {
  try {
    await $.store.set(STORE_HERO_KEY, companion.heroId)
    await $.store.set(STORE_XP_KEY, companion.xp)
    await $.store.set(STORE_LEVEL_KEY, companion.level)
    await $.store.set(STORE_MUTED_KEY, companion.muted)
  } catch {}
}

async function trigger($: EngineInterface, eventKey: string, meta: Record<string, any> = {}): Promise<void> {
  const allHeroes = listHeroPacks().map(p => p.id)
  const res = dispatchCompanionEvent(companion, eventKey, {
    ...meta,
    availableHeroes: allHeroes,
  })
  if (res.changed) {
    invalidateBand($)
    void persistStats($)
  }
}

export const register: Register = on => {
  // 1. Render pixel companion + squad above the Claude Code prompt!
  on('ui.render' as any, { component: 'AbovePrompt' } as any, async ($: EngineInterface, e: any, next: any) => {
    const bandNode = renderAbovePromptBand($, e, companion, getHeroPack)
    if (!bandNode) return next ? next(e) : undefined
    return bandNode
  })

  // 2. Session lifecycle
  on('session.start', async ($, e, next) => {
    try {
      const savedHero = await $.store.get(STORE_HERO_KEY)
      const savedXp = await $.store.get(STORE_XP_KEY)
      const savedLevel = await $.store.get(STORE_LEVEL_KEY)
      const savedMuted = await $.store.get(STORE_MUTED_KEY)
      if (typeof savedHero === 'string' && savedHero) companion.heroId = savedHero
      if (typeof savedXp === 'number') companion.xp = savedXp
      if (typeof savedLevel === 'number' && savedLevel >= 1) companion.level = savedLevel
      if (typeof savedMuted === 'boolean') companion.muted = savedMuted
    } catch {}

    await $.command.register({
      name: 'hero',
      description: 'Choose your pixel hero, summon squadmates, or import a Spriters Resource PNG sheet',
    })
    await $.command.register({
      name: 'morph',
      description: 'Trigger your companion hero morph / suit-up transformation!',
    })

    startTicker($)
    await trigger($, 'session_start')
    return next(e)
  })

  on('session.end', async ($, e, next) => {
    stopTicker()
    cancelPonder()
    await persistStats($)
    return next(e)
  })

  // 3. Turn lifecycle
  on('turn.start', async ($, e, next) => {
    await trigger($, 'reasoning')
    cancelPonder()
    if (typeof $.clock?.after === 'function') {
      ponderTimer = $.clock.after(LONG_REASONING_MS, () => {
        ponderTimer = null
        void trigger($, 'long_reasoning')
      })
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    cancelPonder()
    // Dismiss finished temporary subagent squadmates
    while (companion.squad.length > 0) {
      completeSubagentSquadmate(companion)
    }
    await trigger($, 'done')
    return next(e)
  })

  on('turn.abort', async ($, e, next) => {
    cancelPonder()
    await trigger($, 'oops', { customBubble: '🛑 Aborted!' })
    return next(e)
  }).catch(($, e, next) => next(e))

  // 4. Tool execution reactivity + Subagent Squad Assemble!
  on('tool.call', async ($, e, next) => {
    const toolName = String((e as any)?.tool || '')
    const inputStr = JSON.stringify((e as any)?.input || '')

    if (['Task', 'Agent', 'invoke_subagent', 'Subagent'].includes(toolName) || toolName.toLowerCase().includes('subagent')) {
      const desc = (e as any)?.input?.description || (e as any)?.input?.role || `Squad #${companion.squad.length + 1}`
      await trigger($, 'subagent_spawn', { label: String(desc).slice(0, 18) })
    } else if (toolName === 'Bash') {
      if (inputStr.includes('git commit') || inputStr.includes('git push')) {
        await trigger($, 'git_commit')
      } else {
        await trigger($, 'terminal_command')
      }
    } else if (toolName.toLowerCase().includes('search') || toolName.toLowerCase().includes('fetch')) {
      await trigger($, 'web_search')
    } else if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(toolName)) {
      await trigger($, 'file_edit')
    } else if (['Read', 'Glob', 'Grep', 'LS'].includes(toolName)) {
      await trigger($, 'file_read')
    } else if (toolName === 'Skill') {
      await trigger($, 'skill_invoke')
    } else {
      await trigger($, 'tool_call')
    }

    return next(e)
  })

  // 5. Slash commands: /hero and /morph
  on('command.run', { command: 'morph' }, async $ => {
    await trigger($, 'session_start', { customBubble: '⚡ IT’S MORPHIN TIME!' })
    return { text: `⚡ ${getHeroPack(companion.heroId)?.manifest?.name} morphed into battle stance!` }
  })

  on('command.run', { command: 'hero' }, async ($, e) => {
    const rawArgs = String((e as any)?.args || '').trim()
    const parts = rawArgs.split(/\s+/).filter(Boolean)
    const sub = (parts[0] || 'status').toLowerCase()

    if (sub === 'list') {
      const packs = listHeroPacks()
      const lines = packs.map(
        p => `• ${p.id === companion.heroId ? '👉 ' : ''}${p.id} — ${p.name} [${p.source}] (${p.tagline})`
      )
      return {
        text: `🦸 Available Hero Packs:\n${lines.join('\n')}\n\nSwitch with: /hero <id>  |  Import sheet: /hero import <path/to/sheet.png>`,
      }
    }

    if (sub === 'mute' || sub === 'hide') {
      companion.muted = true
      await persistStats($)
      invalidateBand($)
      return { text: '🫥 Companion band hidden. Run `/hero show` anytime to bring your hero back.' }
    }

    if (sub === 'unmute' || sub === 'show') {
      companion.muted = false
      await persistStats($)
      invalidateBand($)
      return { text: '🦸 Companion band restored!' }
    }

    if (sub === 'squad-mode') {
      const arg = (parts[1] || 'toggle').toLowerCase()
      companion.squadMode = arg === 'toggle' ? !companion.squadMode : arg === 'on' || arg === 'true'
      await persistStats($)
      invalidateBand($)
      return {
        text: companion.squadMode
          ? '🦸 Squad Specialist Mode ENABLED! Team specialists will now respond to matching events (Iron Vanguard edits code, Dragon Ranger shields permissions, Volt Striker scans web, Crimson Ranger executes git commits).'
          : '🦸 Solo Companion Mode restored. Single active hero responds to all events.',
      }
    }

    if (sub === 'squad') {
      const action = (parts[1] || 'assemble').toLowerCase()
      if (action === 'clear') {
        companion.squad = []
        invalidateBand($)
        return { text: '✨ Squad beamed back to base.' }
      }
      await trigger($, 'subagent_spawn', { label: parts[2] || `Wingman #${companion.squad.length + 1}` })
      return { text: `🦸 Squad Assemble! Active squadmates: ${companion.squad.length}` }
    }

    if (sub === 'import') {
      const sheetPath = parts[1]
      const customName = parts.slice(2).join(' ') || undefined
      if (!sheetPath) {
        return { text: 'Usage: /hero import /absolute/path/to/spriters-resource-sheet.png [Hero Name]' }
      }
      try {
        const imported = importSpriteSheetFile(sheetPath, { name: customName })
        companion.heroId = imported.id
        companion.baseHeroId = imported.id
        await trigger($, 'session_start', { customBubble: `⚡ ${imported.manifest.name} joined!` })
        return {
          text:
            `✅ Imported "${imported.manifest.name}" (${imported.id})!\n` +
            `• Auto-removed background: ${imported.manifest.detectedBgHex.join(', ') || 'alpha'}\n` +
            `• Sliced ${imported.manifest.totalIslandsDetected} sprites across ${imported.manifest.totalStripsDetected} strips\n` +
            `• Saved to ${imported.outDir}`,
        }
      } catch (err: any) {
        return { text: `❌ Failed to import sprite sheet: ${err?.message || err}` }
      }
    }

    if (sub === 'status' || !rawArgs) {
      const ansi = renderAnsiStrip(companion, getHeroPack)
      return {
        text:
          `${ansi}\n\nCommands: /hero list | /hero <id> | /hero squad | /hero import <sheet.png> | /morph`,
      }
    }

    // Otherwise treat first arg as hero ID switch (e.g. `/hero iron-vanguard`)
    const available = listHeroPacks()
    const match = available.find(p => p.id === sub || p.name.toLowerCase() === rawArgs.toLowerCase())
    if (!match) {
      return {
        text: `Unknown hero "${rawArgs}". Available: ${available.map(a => a.id).join(', ')}`,
      }
    }

    companion.heroId = match.id
    companion.baseHeroId = match.id
    await trigger($, 'session_start', { customBubble: `⚡ ${match.name} reporting!` })
    return { text: `🦸 Switched active companion to **${match.name}** (Lv.${companion.level}, ${companion.xp}/${xpForNextLevel(companion.level)} XP)!` }
  })
}
