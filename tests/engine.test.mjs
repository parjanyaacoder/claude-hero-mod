import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createCompanionState,
  dispatchCompanionEvent,
  completeSubagentSquadmate,
  stepCompanionTick,
  derivePersonality,
  xpForNextLevel,
} from '../src/engine/state-machine.mjs'
import { listHeroPacks, getHeroPack } from '../src/engine/hero-registry.mjs'
import { renderAnsiStrip, renderAbovePromptBand } from '../src/engine/renderer.mjs'

const frames = () => 2

test('events map to the right companion states', () => {
  const st = createCompanionState('crimson-ranger')
  dispatchCompanionEvent(st, 'file_edit', {}, 1000)
  assert.equal(st.state, 'work')
  dispatchCompanionEvent(st, 'git_commit', {}, 5000)
  assert.equal(st.state, 'finisher')
  dispatchCompanionEvent(st, 'error', {}, 9000)
  assert.equal(st.state, 'ko')
})

test('lower-priority events cannot interrupt a locked high-priority reaction', () => {
  const st = createCompanionState('crimson-ranger')
  dispatchCompanionEvent(st, 'git_commit', {}, 1000)
  const res = dispatchCompanionEvent(st, 'file_read', {}, 1100)
  assert.equal(res.changed, false)
  assert.equal(st.state, 'finisher')
  // oops always wins
  dispatchCompanionEvent(st, 'oops', {}, 1150)
  assert.equal(st.state, 'ko')
})

test('reaction locks expire back to idle after ticks', () => {
  const st = createCompanionState('crimson-ranger')
  dispatchCompanionEvent(st, 'done', {}, 1000)
  for (let i = 0; i < 20; i++) stepCompanionTick(st, frames)
  assert.ok(['idle', 'walk'].includes(st.state))
})

test('subagent spawns assemble squad, completion dismisses them, max 4', () => {
  const st = createCompanionState('crimson-ranger')
  const pool = ['emerald-ranger', 'iron-vanguard', 'volt-beast']
  for (let i = 0; i < 6; i++) {
    dispatchCompanionEvent(st, 'subagent_spawn', { availableHeroes: pool, subagentId: `s${i}` }, 1000 + i * 1000)
  }
  assert.equal(st.squad.length, 4)
  assert.ok(st.squad.every(m => m.heroId !== 'crimson-ranger'))
  assert.equal(completeSubagentSquadmate(st, 's1'), true)
  assert.equal(st.squad.length, 3)
})

test('XP accumulates and levels up with morph', () => {
  const st = createCompanionState('crimson-ranger')
  const need = xpForNextLevel(1)
  let t = 0
  while (st.level === 1) {
    dispatchCompanionEvent(st, 'git_commit', {}, (t += 10000))
  }
  assert.equal(st.level, 2)
  assert.equal(st.state, 'morph')
  assert.ok(st.xp < xpForNextLevel(2))
  assert.ok(need > 0)
})

test('personality is deterministic per hero', () => {
  assert.deepEqual(derivePersonality('volt-beast'), derivePersonality('volt-beast'))
  assert.notDeepEqual(derivePersonality('volt-beast'), derivePersonality('crimson-ranger'))
})

test('wandering stays within band bounds', () => {
  const st = createCompanionState('volt-beast', 20)
  for (let i = 0; i < 500; i++) {
    stepCompanionTick(st, frames)
    assert.ok(st.x >= 1 && st.x <= 16, `x out of bounds: ${st.x}`)
  }
})

test('all 35 built-in hero packs load and ANSI strip renders', () => {
  const ids = listHeroPacks().map(p => p.id)
  const expectedPacks = [
    'super-mario', 'luigi', 'sonic-speed', 'tails-flyer', 'mega-man', 'pyro-dragon',
    'crimson-ranger', 'emerald-ranger', 'cobalt-ranger', 'amber-ranger',
    'rose-ranger', 'shadow-ranger', 'astral-ranger',
    'deka-red', 'deka-blue', 'gokai-red', 'shinken-red',
    'akaranger', 'bun-red', 'ginga-red', 'zyuoh-eagle', 'lupin-red',
    'iron-vanguard', 'star-sentinel', 'thunder-god', 'arachnid-hero',
    'lord-zedd', 'rita-repulsa', 'ivan-ooze', 'tyrannosaurus-dinozord',
    'goku', 'doraemon', 'tom-cat', 'jerry-mouse',
    'volt-beast',
  ]
  for (const id of expectedPacks) {
    assert.ok(ids.includes(id), `missing pack ${id}`)
    const st = createCompanionState(id)
    const out = renderAnsiStrip(st, getHeroPack)
    assert.ok(out.length > 50, `failed rendering strip for ${id}`)
    assert.ok(out.includes('\x1b[38;2;'), `strip for ${id} missing Truecolor ANSI`)
  }
})

test('squad specialist mode switches to correct heroes including Deka Red', () => {
  const st = createCompanionState('crimson-ranger')
  st.squadMode = true
  dispatchCompanionEvent(st, 'mcp_tool_call', {}, 1000)
  assert.equal(st.heroId, 'deka-red')

  st.lockTicksRemaining = 0
  dispatchCompanionEvent(st, 'permission_request', {}, 5000)
  assert.equal(st.heroId, 'star-sentinel')

  st.lockTicksRemaining = 0
  dispatchCompanionEvent(st, 'terminal_command', {}, 10000)
  assert.equal(st.heroId, 'bun-red')
})

test('AbovePrompt band renders on all three surfaces via $.ui.resolve', () => {
  const calls = []
  const el = name => (props, ...children) => {
    calls.push(name)
    return { type: name, props, children }
  }
  const mk = extra => ({ ui: { resolve: () => ({ Box: el('Box'), Text: el('Text'), ...extra }) } })
  const st = createCompanionState('crimson-ranger')

  calls.length = 0
  assert.ok(renderAbovePromptBand(mk({ Image: el('Image') }), { surface: 'terminal' }, st, getHeroPack))
  assert.ok(calls.includes('Image'))

  calls.length = 0
  assert.ok(renderAbovePromptBand(mk({ Svg: el('Svg') }), { surface: 'desktop' }, st, getHeroPack))
  assert.ok(calls.includes('Svg'))

  calls.length = 0
  assert.ok(renderAbovePromptBand(mk({}), { surface: 'terminal' }, st, getHeroPack))
  assert.ok(!calls.includes('Image') && calls.filter(c => c === 'Text').length > 20)

  st.muted = true
  assert.equal(renderAbovePromptBand(mk({}), { surface: 'terminal' }, st, getHeroPack), null)
})
