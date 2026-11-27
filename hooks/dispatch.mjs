#!/usr/bin/env node

/**
 * Lightweight CLI hook dispatcher & statusLine bridge for Claude Code JSON hooks.
 * Reads event name or stdin payload, updates ~/.claude/.claude_heroes_state.json.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createCompanionState, dispatchCompanionEvent } from '../src/engine/state-machine.mjs'
import { getHeroPack, listHeroPacks } from '../src/engine/hero-registry.mjs'
import { renderAnsiStrip } from '../src/engine/renderer.mjs'

const STATE_DIR = join(homedir(), '.claude')
const STATE_PATH = join(STATE_DIR, '.claude_heroes_state.json')
const CONFIG_PATH = join(STATE_DIR, 'claude_hero_events.json')

const modeOrEvent = process.argv[2] || 'status'

let state = createCompanionState('crimson-ranger', 36)
try {
  if (existsSync(STATE_PATH)) {
    state = { ...state, ...JSON.parse(readFileSync(STATE_PATH, 'utf8')) }
  }
  if (existsSync(CONFIG_PATH)) {
    const customConfig = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
    state.eventMap = customConfig.eventMap || customConfig
    if (customConfig.baseHeroId) state.baseHeroId = customConfig.baseHeroId
  }
} catch {}

if (modeOrEvent === '--render-ansi') {
  process.stdout.write(renderAnsiStrip(state, getHeroPack) + '\n')
  process.exit(0)
}

let resolvedEvent = modeOrEvent
const meta = {}

// If Claude Code pipes tool or session JSON on stdin, inspect it to detect specific developer actions
if (!process.stdin.isTTY) {
  try {
    const inputData = readFileSync(0, 'utf8')
    if (inputData && inputData.trim()) {
      const parsed = JSON.parse(inputData)
      const toolName = String(parsed.tool_name || parsed.tool || parsed.name || '')
      const inputStr = JSON.stringify(parsed.tool_input || parsed.input || '')

      if (['Task', 'Agent', 'invoke_subagent', 'Subagent'].includes(toolName) || toolName.toLowerCase().includes('subagent')) {
        resolvedEvent = 'subagent_spawn'
        meta.label = String(parsed.tool_input?.description || parsed.tool_input?.role || 'Squadmate').slice(0, 18)
      } else if (toolName === 'Bash') {
        if (inputStr.includes('git commit') || inputStr.includes('git push')) {
          resolvedEvent = 'git_commit'
        } else {
          resolvedEvent = 'terminal_command'
        }
      } else if (toolName.toLowerCase().includes('search') || toolName.toLowerCase().includes('fetch')) {
        resolvedEvent = 'web_search'
      } else if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(toolName)) {
        resolvedEvent = 'file_edit'
      } else if (['Read', 'Glob', 'Grep', 'LS'].includes(toolName)) {
        resolvedEvent = 'file_read'
      } else if (toolName === 'Skill') {
        resolvedEvent = 'skill_invoke'
      }
    }
  } catch {}
}

const allHeroes = listHeroPacks().map(p => p.id)
dispatchCompanionEvent(state, resolvedEvent, { ...meta, availableHeroes: allHeroes })
if (resolvedEvent === 'done') {
  state.squad = []
}

try {
  mkdirSync(STATE_DIR, { recursive: true })
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2))
} catch {}
