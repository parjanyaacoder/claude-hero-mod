#!/usr/bin/env node

/**
 * Claude Code Universal Native StatusLine Bridge
 * Pinned directly above/at the prompt in Claude Code terminal interface.
 * Reads Claude Code JSON from stdin, advances hero animation tick, and renders the hero strip!
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createCompanionState, stepCompanionTick } from '../src/engine/state-machine.mjs'
import { getHeroPack } from '../src/engine/hero-registry.mjs'
import { renderAnsiStrip } from '../src/engine/renderer.mjs'

const STATE_DIR = join(homedir(), '.claude')
const STATE_PATH = join(STATE_DIR, '.claude_heroes_state.json')

function getFrameCount(heroId, stateName) {
  const pack = getHeroPack(heroId)
  return pack?.manifest?.states?.[stateName]?.frameCount ?? 2
}

let state = createCompanionState('crimson-ranger', 34)
try {
  if (existsSync(STATE_PATH)) {
    const raw = JSON.parse(readFileSync(STATE_PATH, 'utf8'))
    state = { ...state, ...raw }
  }
} catch {}

// Advance one animation tick (wander / pose frame)
stepCompanionTick(state, getFrameCount)

try {
  mkdirSync(STATE_DIR, { recursive: true })
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2))
} catch {}

if (!state.muted) {
  const rendered = renderAnsiStrip(state, getHeroPack)
  if (rendered) {
    process.stdout.write(rendered + '\n')
  }
}
