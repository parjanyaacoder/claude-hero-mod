# claude-hero-mod — Event & Character Architecture

Just like **claudetones** maps sound moods to modern Claude Code agent events, **claude-hero-mod** maps developer lifecycle events to visual character poses, thought bubbles, XP curves, and squad specialist assignments.

With our 21-hero roster enabled, every single lifecycle event in Claude Code is manned by a dedicated, lore-accurate hero specialist!

---

## 1. Core Lifecycle & Thinking Events

| # | Event key | Engine trigger | Hero State | Default Specialist | Animated Pose | Thought Bubble | XP |
|---|---|---|---|---|---|---|---|
| 1 | `session_start` | `session.start` | `morph` | **Akaranger** | Original 1975 Cape Morph | ⚡ Morphing in! | +5 |
| 2 | `reasoning` | `turn.start` | `think` | **Cobalt Ranger** (Tricera) | Algorithmic logic analysis | 💭 Thinking... | +2 |
| 3 | `long_reasoning` | `turn.start + 8s` | `think` | **Shinken Red** (Samurai) | Meditative focus stance | 🧠 Deep plan... | +4 |
| 4 | `terminal_command` | `tool.call {Bash}` | `work` | **Bun Red** (Boonboomger) | High-speed racer revving | >_ Running cmd | +4 |
| 5 | `file_edit` | `tool.call {Edit/Write}` | `work` | **Iron Vanguard** (Avenger) | Arc reactor repulsor weld | ✏️ Forging patch | +5 |
| 6 | `file_read` | `tool.call {View/Glob/Grep}` | `think` | **Rose Ranger** (Ptera) | Aerial sniper scan | 🔍 Reading code | +2 |
| 7 | `tool_call` | `tool.call {other}` | `work` | **Ginga Red** (Starbeast) | Beast claw action | ⚙️ Working | +2 |
| 8 | `error` | `tool.call -> error` | `ko` | **Volt Striker** (Mascot) | Dizzy electric sparks | 💫 Took a hit! | +1 |
| 9 | `done` | `turn.complete` | `finisher` | **Thunder God** (Thor) | Victorious Mjolnir lightning | ✅ Mission clear! | +8 |

---

## 2. Agentic, MCP, and Extensibility Matrix

| # | Event key | Engine trigger | Hero State | Default Specialist | Animated Pose | Thought Bubble | XP |
|---|---|---|---|---|---|---|---|
| 10 | `mcp_connect` | Session MCP server connect | `morph` | **Deka Blue** (SPD Comms) | Satellite link sniper scope | 🔌 Link online! | +4 |
| 11 | `mcp_tool_call` | `tool.call {mcp__*}` | `work` | **Deka Red** (Asset #577612) | Dual Deka Magnum patrol | 🛰️ MCP action | +3 |
| 12 | `skill_invoke` | `tool.call {Skill}` | `morph` | **Astral Ranger** (White Tiger)| Enchanted Saba sword aura | 💿 Skill power! | +6 |
| 13 | `plugin_install` | `command.run {plugin}` | `morph` | **Gokai Red** (Pirate) | Pirate treasure upgrade | ✨ Upgrade! | +8 |
| 14 | `permission_request` | `permission.request` | `guard` | **Star Sentinel** (Cap) | Circular Vibranium shield | 🛡️ Your approval? | +1 |
| 15 | `subagent_spawn` | `tool.call {Agent/swarm}` | `morph` | **Dragon Ranger** (Emerald) | Summons squadmates to band | 🦸 Squad Assemble! | +6 |
| 16 | `context_compact` | `command.run {compact}` | `morph` | **Amber Ranger** (Tiger) | Sabertooth buffer crunch | 📦 Recharging! | +3 |
| 17 | `git_commit` | `tool.call {git commit/push}` | `finisher` | **Shadow Ranger** (Mammoth)| Heavy Obsidian axe slam | 💥 Ship Finisher! | +15 |
| 18 | `oops` | `/oops` | `ko` | **Crimson Ranger** (Tyranno) | Comic fall-flat dizzy | 😵 Caught in 4K! | +0 |

---

## 3. Two Companion Operating Modes

### Mode A: Solo Companion Mode (Default)
You pick any of the 21 heroes (`/hero deka-red`, `/hero iron-vanguard`, `/hero crimson-ranger`, or an imported sheet). That hero stays locked on screen and performs all 18 poses and transitions as you code.

### Mode B: Squad Specialist Mode (`/hero squad-mode on`)
Your heroes act as an elite dispatched team!
- When Claude writes code, **Iron Vanguard** steps in to weld.
- When Claude asks for permission, **Star Sentinel** raises the Vibranium star shield.
- When Claude calls MCP tools, **Deka Red** (Asset #577612) patrols the protocol.
- When Claude searches the web, **Arachnid Hero** slings web lines.
- When Claude builds and executes shell commands, **Bun Red** accelerates the build.
- When Claude commits to git, **Shadow Ranger** slams the Obsidian axe down!
- When subagents spawn, up to 4 squadmates assemble directly beside your leader on the statusline strip.

---

## 4. Synergy with Claudetones

When both `claudetones` and `claude-hero-mod` are active:
1. `git_commit` triggers the **Confetti Pop** audio while the hero slashes the **Ship Finisher**.
2. `permission_request` rings the **Doorbell** chime while **Star Sentinel** raises the **Shield**.
3. `subagent_spawn` plays **DBZ Teleport** while **Dragon Ranger** teleports a squadmate onto the strip!
