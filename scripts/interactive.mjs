#!/usr/bin/env node

/**
 * Interactive Terminal Playground for Claude Hero Mod
 * Lets you test and watch your pixel heroes directly in any terminal
 * WITHOUT needing Claude Code installed!
 */

import { createInterface } from 'node:readline'
import { getHeroPack, listHeroPacks } from '../src/engine/hero-registry.mjs'
import {
  createCompanionState,
  dispatchCompanionEvent,
  completeSubagentSquadmate,
  stepCompanionTick,
  xpForNextLevel,
} from '../src/engine/state-machine.mjs'
import { renderAnsiStrip } from '../src/engine/renderer.mjs'

const st = createCompanionState('crimson-ranger', 36)
const allHeroes = listHeroPacks().map(p => p.id)

function getFrameCount(heroId, stateName) {
  return getHeroPack(heroId)?.manifest?.states?.[stateName]?.frameCount ?? 2
}

function clearAndDraw() {
  process.stdout.write('\x1b[2J\x1b[H')
  console.log('\x1b[1m\x1b[38;2;56;189;248m=== 🦸 CLAUDE HERO MOD — TERMINAL PLAYGROUND ===\x1b[0m')
  console.log('\x1b[90mCommands: edit | commit | agent | search | guard | morph | done | oops | list | hero <id> | squad-mode | quit\x1b[0m\n')
  console.log(renderAnsiStrip(st, getHeroPack))
  console.log('\n\x1b[90m' + '─'.repeat(74) + '\x1b[0m')
  process.stdout.write('\x1b[38;2;56;189;248mhero-cli ❯ \x1b[0m')
}

// Tick loop to animate walking and idle poses
const ticker = setInterval(() => {
  const changed = stepCompanionTick(st, getFrameCount)
  if (changed) {
    clearAndDraw()
  }
}, 220)

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
})

clearAndDraw()

rl.on('line', line => {
  const input = line.trim().toLowerCase()
  const [cmd, ...args] = input.split(/\s+/)

  if (!cmd) {
    stepCompanionTick(st, getFrameCount)
    clearAndDraw()
    return
  }

  if (cmd === 'quit' || cmd === 'exit' || cmd === 'q') {
    clearInterval(ticker)
    rl.close()
    console.log('\n👋 Bye! See you in Claude Code.')
    process.exit(0)
  }

  if (cmd === 'edit' || cmd === 'write') {
    dispatchCompanionEvent(st, 'file_edit', { availableHeroes: allHeroes })
  } else if (cmd === 'commit' || cmd === 'push') {
    dispatchCompanionEvent(st, 'git_commit', { availableHeroes: allHeroes })
  } else if (cmd === 'agent' || cmd === 'subagent' || cmd === 'squad') {
    const label = args.join(' ') || `Subagent #${st.squad.length + 1}`
    dispatchCompanionEvent(st, 'subagent_spawn', { availableHeroes: allHeroes, label })
  } else if (cmd === 'search' || cmd === 'fetch' || cmd === 'web') {
    dispatchCompanionEvent(st, 'web_search', { availableHeroes: allHeroes })
  } else if (cmd === 'read' || cmd === 'grep') {
    dispatchCompanionEvent(st, 'file_read', { availableHeroes: allHeroes })
  } else if (cmd === 'guard' || cmd === 'ask') {
    dispatchCompanionEvent(st, 'permission_request', { availableHeroes: allHeroes })
  } else if (cmd === 'morph' || cmd === 'start') {
    dispatchCompanionEvent(st, 'session_start', { availableHeroes: allHeroes, customBubble: '⚡ IT’S MORPHIN TIME!' })
  } else if (cmd === 'done' || cmd === 'clear') {
    while (st.squad.length > 0) completeSubagentSquadmate(st)
    dispatchCompanionEvent(st, 'done', { availableHeroes: allHeroes })
  } else if (cmd === 'oops' || cmd === 'error') {
    dispatchCompanionEvent(st, cmd === 'oops' ? 'oops' : 'error', { availableHeroes: allHeroes })
  } else if (cmd === 'list' || cmd === 'heroes') {
    const roster = listHeroPacks().map(p => p.id).join(', ')
    st.bubble = `🦸 21 Heroes: ${roster}`
  } else if (cmd === 'squad-mode') {
    st.squadMode = !st.squadMode
    st.bubble = st.squadMode ? '🦸 Squad Specialist Mode ON!' : '🦸 Solo Mode ON!'
  } else if (cmd === 'hero') {
    const pick = args[0]
    const found = listHeroPacks().find(p => p.id === pick || p.name.toLowerCase().includes(pick))
    if (found) {
      st.heroId = found.id
      st.baseHeroId = found.id
      st.bubble = `⚡ Switched to ${found.name}!`
      dispatchCompanionEvent(st, 'session_start', { availableHeroes: allHeroes })
    } else {
      st.bubble = `Heroes: ${allHeroes.join(', ')}`
    }
  }

  clearAndDraw()
})
