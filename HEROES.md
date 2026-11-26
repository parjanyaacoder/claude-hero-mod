# claude-hero-mod — Heroes Roster

The companion character catalog — 4 built-in starter heroes plus unlimited user-imported custom sprite sheets.

---

## 1. Built-in Starters

| ID | Name | Role / Specialty | Key Poses & Finishers | Theme Color |
|---|---|---|---|---|
| `crimson-ranger` | **Crimson Ranger** | Squad Leader & Git Committer | Morph power-up, sword slash finisher, running patrol | `#ef4444` (Crimson) |
| `emerald-ranger` | **Dragon Ranger** | Guardian & Permission Defender | Golden Dragon Shield block, plasma energy wave | `#10b981` (Emerald) |
| `iron-vanguard` | **Iron Vanguard** | Engineer & Code Mutator | Arc reactor chest glow, dual repulsor beam | `#f59e0b` (Gold/Amber) |
| `volt-beast` | **Volt Striker** | Scout & Intel Researcher | Sparking ears, thunderbolt lightning finisher | `#eab308` (Electric Yellow) |

---

## 2. Importing Custom Heroes (Spriters Resource)

You can import any character sheet from [The Spriters Resource](https://www.spriters-resource.com/) (Power Rangers, Avengers, X-Men, Star Wars, Pokémon, Anime) using either:

1. **CLI Command**:
   ```bash
   node cli/compile-sheet.mjs /path/to/custom-sheet.png --id green-ranger --name "Green Ranger"
   ```
2. **In-Chat Slash Command**:
   ```bash
   /hero import /path/to/sheet.png Green Ranger
   ```
3. **Visual Browser Studio**:
   ```bash
   npm run studio
   # Open http://localhost:4321, drag-and-drop the sheet, and click Install!
   ```
