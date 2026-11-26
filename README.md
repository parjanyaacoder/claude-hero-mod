# Claude Hero Mod (MVP)

An interactive pixel-hero companion & squad mod for **Claude Code** (`v2.1.287+`) that lives right above your prompt (`AbovePrompt` band) and lets you turn **any custom sprite sheet** (such as Power Rangers, Avengers, or anime sheets from [The Spriters Resource](https://www.spriters-resource.com/)) into a reactive coding companion.

## Features in the MVP

1. **4-Stage Sprite-Sheet Compiler (`src/compiler/`):**
   * **Zero dependencies** (pure Node/Browser JS PNG decoder + encoder supporting 8-bit Indexed Palette `PLTE`, RGB, and RGBA sheets).
   * **Auto Chroma-Key Removal:** Detects neon sheet backgrounds (`#ff00ff`, `#00ff00`, `#008080`, etc.) and peels nested section boxes.
   * **Connected-Component Island Slicer:** Finds variable-width frames (e.g. `14px` standing vs. `24px` beam finishers) while automatically discarding palette swatch grids and credit banners.
   * **Foot-Baseline Normalization:** Plants every frame's feet on a shared baseline so characters never bounce vertically, and emits **PNGs** (Terminal image protocol), **crisp RLE SVGs** (Claude Desktop), and **24-bit Unicode half-blocks `▀`** (Universal terminal).
2. **4 Built-In Chibi Starters (`packs/`):**
   * `crimson-ranger` (*Crimson Ranger*)
   * `emerald-ranger` (*Dragon Ranger*)
   * `iron-vanguard` (*Iron Vanguard*)
   * `volt-beast` (*Volt Striker*)
3. **Claude Code `AbovePrompt` Engine + Subagent Squad Assemble (`hooks/register.ts`):**
   * Reacts to 19 session & tool lifecycle events (`morph`, `think`, `work`, `guard`, `finisher`, `ko`) with priority collision arbitration.
   * **Subagent Squad Mode:** Every spawned subagent teleports an extra squadmate onto your prompt strip until its task finishes!
4. **Interactive Browser Sprite Studio (`studio/index.html`):**
   * Drag-and-drop any PNG from Spriters Resource, map strips visually, test on a live simulated Claude Code prompt band, and install directly to `~/.claude-heroes/packs/<id>`.

## Quick Start

```bash
# 1. Preview the live animated AbovePrompt band right in your terminal
npm run demo

# 2. Launch the visual Sprite Sheet Studio in your browser (http://localhost:4321)
npm run studio

# 3. Compile any downloaded Spriters Resource PNG from the CLI
npm run compile-sheet -- /path/to/powerrangers-sheet.png --id green-ranger --name "Green Ranger"

# 4. Run the test suite
npm test
```

## Installing into Claude Code

```bash
claude plugin marketplace add /Users/parjanya-heaven/.gemini/antigravity/scratch/claude-hero-mod
claude plugin install hero@claude-hero-mod
```

Inside Claude Code:
* `/hero list` — List built-in and imported heroes
* `/hero iron-vanguard` — Switch active hero
* `/hero import /path/to/sheet.png Red Ranger` — Slice & switch to any Spriters Resource sheet on the fly
* `/hero squad` — Summon a wingman onto the prompt band
* `/morph` — Trigger your hero's transformation animation
