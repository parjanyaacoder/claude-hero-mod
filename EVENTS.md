# claude-hero-mod — Event & Character Architecture

Just like **claudetones** maps sound moods to modern Claude Code agent events, **claude-hero-mod** maps developer lifecycle events to visual character poses, thought bubbles, XP curves, and squad specialist assignments.

---

## 1. Core Lifecycle & Thinking Events

| # | Event key | Engine trigger | Hero State | Default Specialist | Animated Pose | Thought Bubble | XP |
|---|---|---|---|---|---|---|---|
| 1 | `session_start` | `session.start` | `morph` | **Crimson Ranger** | Power-up / Morph stance | ⚡ Morphing in! | +5 |
| 2 | `reasoning` | `turn.start` | `think` | **Volt Striker** | Head tilt / Electric aura | 💭 Thinking... | +2 |
| 3 | `long_reasoning` | `turn.start + 8s` | `think` | **Volt Striker** | Deep calculation | 🧠 Deep plan... | +4 |
| 4 | `terminal_command` | `tool.call {Bash}` | `work` | **Crimson Ranger** | Action stance / striking | >_ Running cmd | +4 |
| 5 | `file_edit` | `tool.call {Edit/Write}` | `work` | **Iron Vanguard** | Repulsor welding / code forge | ✏️ Forging patch | +5 |
| 6 | `file_read` | `tool.call {View/Glob/Grep}` | `think` | **Volt Striker** | Magnifier visor scan | 🔍 Reading code | +2 |
| 7 | `tool_call` | `tool.call {other}` | `work` | Active Hero | Standard tool action | ⚙️ Working | +2 |
| 8 | `error` | `tool.call -> error` | `ko` | Active Hero | Knockback / dizzy sparks | 💫 Took a hit! | +1 |
| 9 | `done` | `turn.complete` | `finisher` | Active Hero | Victory stance | ✅ Mission clear! | +8 |

---

## 2. Agentic, MCP, and Extensibility Matrix

| # | Event key | Engine trigger | Hero State | Default Specialist | Animated Pose | Thought Bubble | XP |
|---|---|---|---|---|---|---|---|
| 10 | `mcp_connect` | Session MCP server connect | `morph` | **Iron Vanguard** | Satellite / antenna link | 🔌 Link online! | +4 |
| 11 | `mcp_tool_call` | `tool.call {mcp__*}` | `work` | **Iron Vanguard** | Hologram interaction | 🛰️ MCP action | +3 |
| 12 | `skill_invoke` | `tool.call {Skill}` | `morph` | Active Hero | TM disc / skill aura | 💿 Skill power! | +6 |
| 13 | `plugin_install` | `command.run {plugin}` | `morph` | Active Hero | Level-up transformation | ✨ Upgrade! | +8 |
| 14 | `permission_request` | `permission.request` | `guard` | **Dragon Ranger** | Golden Shield raised | 🛡️ Your approval? | +1 |
| 15 | `subagent_spawn` | `tool.call {Agent/swarm}` | `morph` | **Squad Assemble** | Squadmate teleports in | 🦸 Squad Assemble! | +6 |
| 16 | `context_compact` | `command.run {compact}` | `morph` | Active Hero | Compression recharge | 📦 Recharging! | +3 |
| 17 | `git_commit` | `tool.call {git commit/push}` | `finisher` | **Crimson Ranger** | Full plasma beam slash | 💥 Ship Finisher! | +15 |
| 18 | `oops` | `/oops` | `ko` | Active Hero | Fall flat on face | 😵 Caught in 4K! | +0 |

---

## 3. Two Companion Operating Modes

### Mode A: Solo Companion Mode (Default)
You pick a single favorite hero (`/hero crimson-ranger` or `/hero iron-vanguard` or an imported custom sheet). That hero stays on screen and performs all 18 poses and transitions as you code.

### Mode B: Squad Specialist Mode (`/hero squad-mode on`)
Your heroes act as a specialized team! 
- When Claude writes code, **Iron Vanguard** welds the patch.
- When Claude asks for tool approval, **Dragon Ranger** raises the shield.
- When Claude searches the web or ponders, **Volt Striker** sparks.
- When Claude commits to git, **Crimson Ranger** fires the team finisher!
- When subagents spawn, each subagent gets its own squadmate on the strip!

---

## 4. Synergy with Claudetones

When both `claudetones` and `claude-hero-mod` are installed:
1. `git_commit` triggers the **Confetti Pop** audio while the hero slashes the **Plasma Beam Finisher**.
2. `permission_request` rings the **Doorbell** while the hero raises the **Dragon Shield**.
3. `subagent_spawn` plays **DBZ Teleport** while the hero **Teleports a Squadmate** onto the prompt strip!
