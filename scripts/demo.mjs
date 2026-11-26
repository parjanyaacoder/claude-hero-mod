#!/usr/bin/env node

/**
 * Live Terminal Showcase of the Claude Hero Mod AbovePrompt Band!
 * Demonstrates walking, reading code, Subagent Squad Assemble, Morphing, and Git Commit Finishers.
 */

import { getHeroPack, listHeroPacks } from '../src/engine/hero-registry.mjs'
import {
  createCompanionState,
  dispatchCompanionEvent,
  completeSubagentSquadmate,
  stepCompanionTick,
} from '../src/engine/state-machine.mjs'
import { renderAnsiStrip } from '../src/engine/renderer.mjs'

const isStaticSnapshot = process.argv.includes('--snapshot')
const heroArg = process.argv.find(a => a.startsWith('--hero='))?.split('=')[1] || 'crimson-ranger'

const st = createCompanionState(heroArg, 34)
const allHeroes = listHeroPacks().map(p => p.id)

function getFrameCount(heroId, stateName) {
  return getHeroPack(heroId)?.manifest?.states?.[stateName]?.frameCount ?? 2
}

if (isStaticSnapshot) {
  console.log('\n=== 1. Solo Companion (Session Start Morph) ===')
  dispatchCompanionEvent(st, 'session_start', { availableHeroes: allHeroes })
  console.log(renderAnsiStrip(st, getHeroPack))

  console.log('\n=== 2. Subagent Squad Assemble (3 Heroes Working Together!) ===')
  dispatchCompanionEvent(st, 'subagent_spawn', { availableHeroes: allHeroes, label: 'Explore Code' }, Date.now() + 1000)
  dispatchCompanionEvent(st, 'subagent_spawn', { availableHeroes: allHeroes, label: 'Run Tests' }, Date.now() + 2000)
  st.state = 'work'
  st.bubble = '✏️ Forging patch'
  console.log(renderAnsiStrip(st, getHeroPack))

  console.log('\n=== 3. Git Commit Plasma Beam Finisher! ===')
  completeSubagentSquadmate(st)
  completeSubagentSquadmate(st)
  dispatchCompanionEvent(st, 'git_commit', { availableHeroes: allHeroes }, Date.now() + 3000)
  st.frameIndex = 1
  console.log(renderAnsiStrip(st, getHeroPack))
  process.exit(0)
}

const scriptedTimeline = [
  { tick: 0, fn: () => dispatchCompanionEvent(st, 'session_start', { availableHeroes: allHeroes }) },
  { tick: 6, fn: () => { st.lockTicksRemaining = 0; st.state = 'walk'; st.bubble = '👀 Watching workspace...' } },
  { tick: 13, fn: () => dispatchCompanionEvent(st, 'file_edit', { availableHeroes: allHeroes }) },
  { tick: 19, fn: () => dispatchCompanionEvent(st, 'subagent_spawn', { availableHeroes: allHeroes, label: 'Research Agent' }) },
  { tick: 23, fn: () => dispatchCompanionEvent(st, 'subagent_spawn', { availableHeroes: allHeroes, label: 'Test Runner' }) },
  { tick: 30, fn: () => { completeSubagentSquadmate(st); completeSubagentSquadmate(st); dispatchCompanionEvent(st, 'git_commit', { availableHeroes: allHeroes }) } },
]

let tick = 0
const totalTicks = 38

const timer = setInterval(() => {
  const action = scriptedTimeline.find(s => s.tick === tick)
  if (action) action.fn()
  else stepCompanionTick(st, getFrameCount)

  const frameStr = renderAnsiStrip(st, getHeroPack)
  process.stdout.write('\x1b[2J\x1b[H')
  process.stdout.write('\x1b[1mClaude Code — AbovePrompt Hero Companion Live Demo\x1b[0m\n\n')
  process.stdout.write(frameStr + '\n')
  process.stdout.write('\x1b[90m> claude "Ship the new feature and run subagents..."\x1b[0m\n')

  tick++
  if (tick >= totalTicks) {
    clearInterval(timer)
  }
}, 180)
