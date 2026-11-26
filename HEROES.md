# claude-hero-mod — Heroes Roster

The companion character catalog — 21 built-in heroes covering the entire Mighty Morphin / Zyuranger squad, iconic Spriters Resource Super Sentai customs (highlighting **Deka Red Asset #577612**), Armored Avengers, and elemental mascots. Plus unlimited user-imported custom sprite sheets.

---

## 1. The Mighty Morphin / Zyuranger Squad

| ID | Name | Role / Specialty | Signature Aesthetic | Default Specialist Event |
|---|---|---|---|---|
| `crimson-ranger` | **Crimson Ranger** | Field Commander | Red suit, white diamonds, power sword | `oops` (Emergency recovery) |
| `emerald-ranger` | **Dragon Ranger** | Armored 6th Ranger | Emerald suit, golden dragon shield | `subagent_spawn` (Dragonzord summon) |
| `cobalt-ranger` | **Cobalt Ranger** | Tech Tactician | Sapphire suit, triceratops horn accents | `reasoning` (Algorithmic logic) |
| `amber-ranger` | **Amber Ranger** | High-Velocity Scout | Amber yellow, sabertooth fangs visor | `context_compact` (Buffer compaction) |
| `rose-ranger` | **Rose Ranger** | Aerial Sniper | Magenta/rose suit, aerodynamic visor | `file_read` (File inspection & scan) |
| `shadow-ranger` | **Shadow Ranger** | Heavy Vanguard | Obsidian black, mastodon tusks visor | `git_commit` (Solid bedrock commits) |
| `astral-ranger` | **Astral Ranger** | Legendary Master | Pearlescent white, gold vest, Saba cutlass | `skill_invoke` (Enchanted skill execution) |

---

## 2. Spriters Resource Super Sentai Customs (Layla-Style)

From [`spriters-resource.com/custom_edited/powerrangerssupersentaicustoms/`](https://www.spriters-resource.com/custom_edited/powerrangerssupersentaicustoms/):

| ID | Name | Series & Origin | Signature Gear | Default Specialist Event |
|---|---|---|---|---|
| `deka-red` | **Deka Red** | **Tokusou Sentai Dekaranger (Asset #577612)** | Dual Deka Magnums, #1 police chest badge, red ear siren | `mcp_tool_call` (MCP Protocol Inspection) |
| `deka-blue` | **Deka Blue** | Tokusou Sentai Dekaranger | Long-barrel Deka sniper rifle, #2 squad badge | `mcp_connect` (MCP Server Link Online) |
| `gokai-red` | **Gokai Red** | Kaizoku Sentai Gokaiger | High black pirate coat collar, crossed cutlass crest | `plugin_install` (Looting & Installing Plugins) |
| `shinken-red` | **Shinken Red** | Samurai Sentai Shinkenger | Kanji "火" (Fire) visor, Rekka Daizantou flame greatsword | `long_reasoning` (Deep Meditative Planning) |
| `akaranger` | **Akaranger** | Himitsu Sentai Goranger (1975) | Original yellow goggles, flowing silver cape, Red Viche whip | `session_start` (Pioneer Morph-In) |
| `bun-red` | **Bun Red** | Bakuage Sentai Boonboomger (2024) | Tachometer tire gauge visor, white racing trim | `terminal_command` (Speed Command Execution) |
| `ginga-red` | **Ginga Red** | Seijuu Sentai Gingaman / Lost Galaxy | Jagged beast fangs chest pattern, Starbeast claw | `tool_call` (Wild Tool Strike) |
| `zyuoh-eagle` | **Zyuoh Eagle** | Doubutsu Sentai Zyuohger | Pixelated eagle beak visor, gliding wing slash | Tool fallback & diff flight |
| `lupin-red` | **Lupin Red** | Kaitou Sentai Lupinranger | Top-hat silhouette visor, crimson phantom thief cape | State retrieval & stealth ops |

---

## 3. Armored Avengers & Companions (Prompt #1 Crossover)

| ID | Name | Role / Specialty | Signature Aesthetic | Default Specialist Event |
|---|---|---|---|---|
| `iron-vanguard` | **Iron Vanguard** | Arc Engineer | Gold/Crimson titanium armor, cyan arc core, repulsor blast | `file_edit` (Welding & Forging Patches) |
| `star-sentinel` | **Star Sentinel** | Tactical Guardian | Navy suit, white star chest, circular Vibranium star shield | `permission_request` (Approval Gatekeeper) |
| `thunder-god` | **Thunder God** | Asgardian Finisher | Winged silver helm, red cape, enchanted Mjolnir war hammer | `done` (Victorious Lightning Strike) |
| `arachnid-hero` | **Arachnid Hero** | Web Slinger | Webbed suit, wide expressive white bug-eyes, dual web shooters | `web_search` (Web Crawling & Search) |
| `volt-beast` | **Volt Striker** | Mascot Companion | Electric yellow rodent, thunderbolt tail, dizzy recovery | `error` (High-Voltage Error Recovery) |

---

## 4. How to Use & Morph Between Heroes

### In Claude Code (Slash Commands)
- Switch your active companion anytime:
  ```bash
  /hero deka-red
  /hero star-sentinel
  /hero shinken-red
  ```
- Toggle **Squad Specialist Mode**:
  ```bash
  /hero squad-mode on
  ```
- Trigger a dramatic team morph:
  ```bash
  /morph
  ```

### In Visual Browser Studio (`npm run studio`)
Open `http://localhost:4321` in your browser. Click any hero preset button in the top bar to preview their idle, walk, morph, and finisher animations, or drag and drop any new sprite sheet from The Spriters Resource!
