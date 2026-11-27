/**
 * Pure, deterministic Companion & Squad State Machine for Claude Code.
 * Zero I/O dependencies so it can be unit-tested and run in both Node and Browser Studio.
 */

export const EVENT_PRIORITY = {
  oops: 100,
  error: 95,
  done: 90,
  permission_request: 85,
  plugin_install: 80,
  mcp_connect: 75,
  git_commit: 70,
  session_start: 65,
  subagent_spawn: 60,
  skill_invoke: 55,
  web_search: 52,
  mcp_tool_call: 50,
  context_compact: 45,
  long_reasoning: 40,
  reasoning: 35,
  file_edit: 30,
  terminal_command: 25,
  file_read: 15,
  tool_call: 10,
}

export const EVENT_TO_REACTION = {
  session_start: { state: 'morph', bubble: '⚡ Morphing in!', durationTicks: 8, xp: 5 },
  reasoning: { state: 'think', bubble: '💭 Thinking...', durationTicks: 10, xp: 2 },
  long_reasoning: { state: 'think', bubble: '🧠 Deep plan...', durationTicks: 14, xp: 4 },
  file_read: { state: 'think', bubble: '🔍 Reading code', durationTicks: 6, xp: 2 },
  web_search: { state: 'think', bubble: '🌐 Scanning web', durationTicks: 8, xp: 3 },
  file_edit: { state: 'work', bubble: '✏️ Forging patch', durationTicks: 8, xp: 5 },
  terminal_command: { state: 'work', bubble: '>_ Running cmd', durationTicks: 8, xp: 4 },
  mcp_connect: { state: 'morph', bubble: '🔌 Link online!', durationTicks: 6, xp: 4 },
  mcp_tool_call: { state: 'work', bubble: '🛰️ MCP action', durationTicks: 7, xp: 3 },
  skill_invoke: { state: 'morph', bubble: '💿 Skill power!', durationTicks: 8, xp: 6 },
  plugin_install: { state: 'morph', bubble: '✨ Upgrade!', durationTicks: 8, xp: 8 },
  subagent_spawn: { state: 'morph', bubble: '🦸 Squad Assemble!', durationTicks: 8, xp: 6 },
  permission_request: { state: 'guard', bubble: '🛡️ Your approval?', durationTicks: 16, xp: 1 },
  context_compact: { state: 'morph', bubble: '📦 Recharging!', durationTicks: 6, xp: 3 },
  git_commit: { state: 'finisher', bubble: '💥 Ship Finisher!', durationTicks: 10, xp: 15 },
  done: { state: 'finisher', bubble: '✅ Mission clear!', durationTicks: 8, xp: 8 },
  error: { state: 'ko', bubble: '💫 Took a hit!', durationTicks: 10, xp: 1 },
  oops: { state: 'ko', bubble: '😵 Caught in 4K!', durationTicks: 12, xp: 0 },
}

export const EVENT_SPECIALIST_MAP = {
  session_start: 'akaranger',
  reasoning: 'cobalt-ranger',
  long_reasoning: 'shinken-red',
  file_read: 'rose-ranger',
  web_search: 'arachnid-hero',
  file_edit: 'iron-vanguard',
  terminal_command: 'bun-red',
  mcp_connect: 'deka-blue',
  mcp_tool_call: 'deka-red',
  skill_invoke: 'astral-ranger',
  plugin_install: 'gokai-red',
  permission_request: 'star-sentinel',
  subagent_spawn: 'emerald-ranger',
  context_compact: 'amber-ranger',
  git_commit: 'shadow-ranger',
  done: 'thunder-god',
  error: 'volt-beast',
  oops: 'crimson-ranger',
}

// 32-bit deterministic PRNG (mulberry32) seeded from hero ID
export function hashString(str) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function derivePersonality(heroId) {
  const rng = mulberry32(hashString(heroId || 'crimson-ranger'))
  return {
    restlessness: 0.35 + rng() * 0.45, // chance to patrol vs stand idle
    pace: 1 + Math.floor(rng() * 2), // columns moved per walk step
    heroism: 0.4 + rng() * 0.5, // chance to strike occasional morph/guard pose
  }
}

export function xpForNextLevel(level) {
  // Classic medium-fast curve scaled for coding sessions
  return Math.max(20, Math.floor(25 * Math.pow(level, 1.35)))
}

export function createCompanionState(initialHeroId = 'crimson-ranger', maxColumns = 36) {
  return {
    heroId: initialHeroId,
    baseHeroId: initialHeroId,
    squadMode: false,
    x: 4,
    maxColumns,
    facing: 'right',
    state: 'idle',
    frameIndex: 0,
    ticksInState: 0,
    lockTicksRemaining: 0,
    currentPriority: 0,
    lastEventTime: 0,
    bubble: '⚡ Ready for orders',
    xp: 0,
    level: 1,
    turnsCompleted: 0,
    muted: false,
    squad: [], // [{ subagentId, heroId, x, facing, state, frameIndex, label }]
    rngSeed: hashString(initialHeroId),
  }
}

function nextRand(st) {
  const fn = mulberry32(st.rngSeed)
  const val = fn()
  st.rngSeed = (st.rngSeed + 0x9e3779b9) >>> 0
  return val
}

/**
 * Applies a Claude Code lifecycle or tool event to the companion state with priority arbitration.
 */
export function dispatchCompanionEvent(st, eventKey, meta = {}, now = Date.now()) {
  const reaction = EVENT_TO_REACTION[eventKey]
  if (!reaction) return { changed: false, reason: 'unknown_event' }

  const incomingPriority = EVENT_PRIORITY[eventKey] ?? 10
  const elapsed = now - (st.lastEventTime || 0)

  // Priority collision guard (250ms window + active high-priority lock)
  if (
    eventKey !== 'oops' &&
    st.lockTicksRemaining > 0 &&
    elapsed < 400 &&
    incomingPriority < st.currentPriority
  ) {
    return { changed: false, reason: 'lower_priority_dropped' }
  }

  const activeMap = st.eventMap || (st.squadMode ? EVENT_SPECIALIST_MAP : null)
  if (activeMap && activeMap[eventKey]) {
    st.heroId = activeMap[eventKey]
  }

  st.state = reaction.state
  st.frameIndex = 0
  st.ticksInState = 0
  st.lockTicksRemaining = reaction.durationTicks
  st.currentPriority = incomingPriority
  st.lastEventTime = now
  st.bubble = meta.customBubble || reaction.bubble

  // Award XP & check level-up!
  let leveledUp = false
  st.xp += reaction.xp
  while (st.xp >= xpForNextLevel(st.level)) {
    st.xp -= xpForNextLevel(st.level)
    st.level += 1
    leveledUp = true
  }
  if (leveledUp) {
    st.state = 'morph'
    st.lockTicksRemaining = 10
    st.bubble = `🌟 LEVEL UP! Lv.${st.level}!`
  }

  if (eventKey === 'done') {
    st.turnsCompleted += 1
  }

  // Subagent Squad Assemble!
  if (eventKey === 'subagent_spawn') {
    const availablePool = meta.availableHeroes?.length
      ? meta.availableHeroes.filter(id => id !== st.heroId)
      : ['emerald-ranger', 'iron-vanguard', 'volt-beast'].filter(id => id !== st.heroId)

    if (st.squad.length < 4 && availablePool.length > 0) {
      const pick = availablePool[st.squad.length % availablePool.length]
      const subId = meta.subagentId || `sub_${Date.now()}_${st.squad.length}`
      const slotX = Math.min(st.maxColumns - 4, 10 + st.squad.length * 7)
      st.squad.push({
        subagentId: subId,
        heroId: pick,
        x: slotX,
        facing: slotX > st.x ? 'left' : 'right',
        state: 'morph',
        frameIndex: 0,
        ticksAlive: 0,
        label: meta.label || `Agent #${st.squad.length + 1}`,
      })
    }
  }

  return { changed: true, leveledUp }
}

/**
 * Dismisses a specific subagent (or oldest squadmate) when a subagent completes its work.
 */
export function completeSubagentSquadmate(st, subagentId = null) {
  if (st.squad.length === 0) return false
  if (subagentId) {
    const idx = st.squad.findIndex(m => m.subagentId === subagentId)
    if (idx >= 0) {
      st.squad.splice(idx, 1)
      return true
    }
  }
  st.squad.shift()
  return true
}

/**
 * Advances animation frames and autonomous Shimeji/Tamagotchi wandering by 1 tick (~220ms).
 * Returns `true` when visual output changed so the caller only invalidates UI when needed!
 */
export function stepCompanionTick(st, getFrameCountForHeroState) {
  const prevSnapshot = `${st.state}:${st.frameIndex}:${st.x}:${st.facing}:${st.squad.length}`

  const mainFrames = Math.max(1, getFrameCountForHeroState(st.heroId, st.state) || 2)
  st.ticksInState += 1
  st.frameIndex = (st.frameIndex + 1) % mainFrames

  if (st.lockTicksRemaining > 0) {
    st.lockTicksRemaining -= 1
    if (st.lockTicksRemaining === 0) {
      st.currentPriority = 0
      st.state = 'idle'
      st.frameIndex = 0
      st.bubble = ''
      if ((st.squadMode || st.eventMap) && (st.eventMap?.idle || st.baseHeroId)) {
        st.heroId = st.eventMap?.idle || st.baseHeroId
      }
    }
  } else {
    // Autonomous wandering behavior seeded by hero personality
    const traits = derivePersonality(st.heroId)
    if (st.state === 'walk') {
      const dir = st.facing === 'right' ? 1 : -1
      const nextX = st.x + dir * traits.pace
      if (nextX <= 1) {
        st.x = 1
        st.facing = 'right'
      } else if (nextX >= st.maxColumns - 4) {
        st.x = Math.max(1, st.maxColumns - 4)
        st.facing = 'left'
      } else {
        st.x = nextX
      }
      if (st.ticksInState >= 6 && nextRand(st) > traits.restlessness) {
        st.state = 'idle'
        st.frameIndex = 0
        st.ticksInState = 0
      }
    } else {
      // Currently idle
      if (st.ticksInState >= 4 && nextRand(st) < traits.restlessness) {
        st.state = 'walk'
        st.frameIndex = 0
        st.ticksInState = 0
        if (nextRand(st) < 0.35) {
          st.facing = st.facing === 'right' ? 'left' : 'right'
        }
      }
    }
  }

  // Advance active subagent squadmates
  for (const mate of st.squad) {
    mate.ticksAlive += 1
    if (mate.state === 'morph' && mate.ticksAlive >= 4) {
      mate.state = 'work'
      mate.frameIndex = 0
    } else {
      const fCount = Math.max(1, getFrameCountForHeroState(mate.heroId, mate.state) || 2)
      mate.frameIndex = (mate.frameIndex + 1) % fCount
    }
  }

  const nextSnapshot = `${st.state}:${st.frameIndex}:${st.x}:${st.facing}:${st.squad.length}:${st.squad.map(m => m.frameIndex).join(',')}`
  return prevSnapshot !== nextSnapshot
}
