# Claude Hero Mod

An interactive pixel-hero companion & squad mod for **Claude Code** (`v2.1.287+`) that lives right above your prompt (`AbovePrompt` band) and lets you turn **any character that exists on [The Spriters Resource](https://www.spriters-resource.com/)** (over 323,000+ sprite sheets across 118 systems) into a reactive coding companion.

---

## 🌟 What Makes This Special

1. **Universal Spriters Resource Ingestion Engine:**
   * Fetch and slice **any character** across the entire Spriters Resource archive: Nintendo (NES/SNES/N64/GBA/DS), Sega (Genesis/Dreamcast), Sony (PS1/PS2), Capcom Arcade, Custom/Edited, and more.
   * Direct CLI fetcher: `npm run spriters:fetch <url-or-asset-id>`
   * In-Studio URL bar: Paste any Spriters Resource URL or numeric ID to auto-slice and install with 1 click.
   * Drag-and-drop any PNG downloaded from the site.

2. **4-Stage Sprite-Sheet Compiler (`src/compiler/`):**
   * **Zero external dependencies** (pure Node & Browser JS).
   * **Auto Chroma-Key Background Removal:** Cleans neon borders (`#ff00ff`, `#00ff00`, `#008080`, etc.) and inner section boxes.
   * **Connected-Component Island Slicer:** Isolates variable-width animation frames (idle, walk, morph, work, finisher) while auto-filtering palette swatches and header banners.
   * **Foot-Baseline Normalization:** Aligns character feet across all frames so animations stay anchored to the floor.
   * **Multi-Surface Rendering:** Emits 3× PNGs for image-capable terminals, crisp vector SVGs for Claude Desktop, and 24-bit Truecolor Unicode Half-Blocks (`▀`) for universal terminals.

3. **Multi-Franchise Built-in Catalog (27 Starter Packs):**
   * **Nintendo Classics:** `super-mario` (Super Mario Bros), `luigi` (Super Mario World)
   * **Sega Genesis:** `sonic-speed` (Sonic Speedster), `tails-flyer` (Tails)
   * **Capcom Classics:** `mega-man` (Mega Buster)
   * **Pokémon Mascots:** `volt-beast` (Volt Striker), `pyro-dragon` (Charizard)
   * **Mighty Morphin / Zyuranger:** `crimson-ranger`, `emerald-ranger`, `cobalt-ranger`, `amber-ranger`, `rose-ranger`, `shadow-ranger`, `astral-ranger`
   * **Spriters Resource Sentai Customs:** `deka-red` (Asset #577612), `deka-blue`, `gokai-red`, `shinken-red`, `akaranger`, `bun-red`, `ginga-red`, `zyuoh-eagle`, `lupin-red`
   * **Armored Avengers:** `iron-vanguard`, `star-sentinel`, `thunder-god`, `arachnid-hero`

4. **18-Event Lifecycle State Machine & Squad Specialist Mode:**
   * Full priority collision arbitration inspired by Claudetones.
   * **Solo Mode:** Your chosen hero reacts to all events and levels up.
   * **Squad Specialist Mode (`/hero squad-mode on`):** Each of the 18 lifecycle events dispatches a dedicated specialist hero!
   * **Subagent Squad Assemble:** Whenever Claude Code spawns a subagent or swarm worker, a squadmate teleports onto your prompt strip until the task completes!

---

## 🚀 Quick Start

```bash
# 1. Preview the animated AbovePrompt band in your terminal
npm run demo

# 2. Test interactively in your terminal (no Claude Code required!)
npm run interactive

# 3. Launch the visual Sprite Sheet Studio in your browser (http://localhost:4321)
npm run studio

# 4. Fetch and compile ANY sheet from The Spriters Resource
npm run spriters:fetch -- https://www.spriters-resource.com/nes/supermariobros/asset/52569/
# Or by asset ID:
npm run spriters:fetch -- 577612 --name "Deka Red"

# 5. Run the test suite (20/20 passing)
npm test
```

---

## 💻 Installing into Claude Code

```bash
claude plugin marketplace add /Users/parjanya-heaven/.gemini/antigravity/scratch/claude-hero-mod
claude plugin install hero@claude-hero-mod
```

### Slash Commands:
* `/hero list` — List all built-in and imported heroes
* `/hero <id>` — Switch active companion (e.g. `/hero deka-red`, `/hero super-mario`, `/hero sonic-speed`)
* `/hero squad-mode on` — Enable Squad Specialist dispatch across 18 lifecycle events
* `/hero import <url-or-path> [Name]` — Import & compile any Spriters Resource sheet on the fly
* `/morph` — Trigger your hero's morph transformation animation
