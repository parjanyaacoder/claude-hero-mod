import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// 1. Read stitch_ui/code.html
const rawHtml = readFileSync(join(ROOT, 'stitch_ui', 'code.html'), 'utf8')

// 2. Read full 66-asset catalog from Spriters Resource
const catalog66 = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'spriters-catalog.json'), 'utf8'))

// 3. Add Nintendo, Sega & Capcom Classics to ensure complete multi-franchise roster
const classics = [
  {
    id: 'super-mario',
    assetId: '001042',
    name: 'Super Mario',
    style: 'Classic 8-Bit Platformer',
    section: 'Super Mario Bros.',
    series: 'Nintendo Classics',
    year: 1985,
    category: 'classics',
    color: '#d97757',
    url: 'https://www.spriters-resource.com/nes/supermariobros/',
  },
  {
    id: 'luigi',
    assetId: '002048',
    name: 'Luigi',
    style: '16-Bit Plumber Platformer',
    section: 'Super Mario World',
    series: 'Nintendo Classics',
    year: 1990,
    category: 'classics',
    color: '#7dd3a8',
    url: 'https://www.spriters-resource.com/snes/supermarioworld/',
  },
  {
    id: 'sonic-speed',
    assetId: '008814',
    name: 'Sonic Speedster',
    style: '16-Bit Dash & Spin',
    section: 'Sonic The Hedgehog',
    series: 'Sega Genesis Archive',
    year: 1991,
    category: 'classics',
    color: '#38bdf8',
    url: 'https://www.spriters-resource.com/genesis/sonic1/',
  },
  {
    id: 'tails-flyer',
    assetId: '008815',
    name: 'Tails Flyer',
    style: 'Two-Tailed Tech Prodigy',
    section: 'Sonic The Hedgehog 2',
    series: 'Sega Genesis Archive',
    year: 1992,
    category: 'classics',
    color: '#f5c26b',
    url: 'https://www.spriters-resource.com/genesis/sonic2/',
  },
  {
    id: 'mega-man',
    assetId: '003310',
    name: 'Mega Buster',
    style: 'Capcom Blue Bomber',
    section: 'Mega Man 2',
    series: 'Capcom Classics',
    year: 1988,
    category: 'classics',
    color: '#60a5fa',
    url: 'https://www.spriters-resource.com/nes/megaman2/',
  },
]

function getHeroColor(item) {
  const n = (item.name || '').toLowerCase()
  const c = item.category
  if (c === 'villain') {
    if (n.includes('ooze')) return '#a855f7'
    if (n.includes('rita')) return '#10b981'
    return '#ffb4ab'
  }
  if (c === 'zord') return '#f5c26b'
  if (n.includes('blue') || n.includes('ao') || n.includes('cobalt')) return '#3b82f6'
  if (n.includes('green') || n.includes('mido') || n.includes('emerald')) return '#7dd3a8'
  if (n.includes('yellow') || n.includes('ki') || n.includes('amber')) return '#facc15'
  if (n.includes('pink') || n.includes('momo') || n.includes('rose')) return '#f472b6'
  if (n.includes('black') || n.includes('shadow')) return '#94a3b8'
  if (n.includes('white') || n.includes('astral')) return '#f8fafc'
  return '#d97757'
}

const fullCatalog = [
  ...classics,
  ...catalog66.map(item => ({
    ...item,
    color: getHeroColor(item),
    category: item.category === 'hero' || item.category === 'team' ? 'sentai' : (item.category === 'zord' ? 'zords' : (item.category === 'villain' ? 'villains' : 'sentai')),
  })),
]

// Enhanced script to handle dynamic 66-asset rendering and event mapping
const enhancedScript = `
  <script>
    const FULL_CATALOG = ${JSON.stringify(fullCatalog, null, 2)};

    let activeTargetEvent = 'session.start';
    let activeTargetSlotId = 'slot-session-start';

    // Current event assignments
    const currentAssignments = {
      'session.start': 'Crimson Ranger',
      'turn.start': 'Akaranger',
      'turn.start > 8s': 'Dragon Ranger',
      'tool.call: Bash': 'Sonic Speedster',
      'tool.call: Edit': 'Super Mario',
      'isError: true': 'Lord Zedd',
      'turn.complete': 'Tyrannosaurus Dinozord',
    };

    function switchEnv(env) {
      const tabDesktop = document.getElementById('tab-desktop');
      const tabTerminal = document.getElementById('tab-terminal');
      const panelDesktop = document.getElementById('panel-desktop');
      const panelTerminal = document.getElementById('panel-terminal');

      if (env === 'desktop') {
        tabDesktop.setAttribute('aria-selected', 'true');
        tabDesktop.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-primary-container text-on-primary-container font-label text-label-lg transition-colors duration-state-change';
        tabTerminal.setAttribute('aria-selected', 'false');
        tabTerminal.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded text-on-surface-variant hover:text-on-surface font-label text-label-lg transition-colors duration-state-change';
        panelDesktop.classList.remove('hidden');
        panelTerminal.classList.add('hidden');
      } else {
        tabTerminal.setAttribute('aria-selected', 'true');
        tabTerminal.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-primary-container text-on-primary-container font-label text-label-lg transition-colors duration-state-change';
        tabDesktop.setAttribute('aria-selected', 'false');
        tabDesktop.className = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded text-on-surface-variant hover:text-on-surface font-label text-label-lg transition-colors duration-state-change';
        panelTerminal.classList.remove('hidden');
        panelDesktop.classList.add('hidden');
      }
    }

    function selectSequenceStep(index, eventTag, badge, speech, heroName, color, showSquad) {
      const steps = document.querySelectorAll('.seq-step');
      steps.forEach((s, i) => {
        if (i === index) {
          s.classList.add('bg-surface-container-high', 'border-primary');
          s.classList.remove('bg-surface-container-low', 'border-outline-variant');
        } else {
          s.classList.remove('bg-surface-container-high', 'border-primary');
          s.classList.add('bg-surface-container-low', 'border-outline-variant');
        }
      });

      document.getElementById('seq-active-name').textContent = heroName;
      document.getElementById('seq-active-event').textContent = eventTag;

      document.getElementById('desktop-hero-name').textContent = heroName;
      document.getElementById('desktop-state-badge').textContent = '(' + badge + ')';
      document.getElementById('desktop-speech').textContent = speech;
      document.getElementById('desktop-event-tag').textContent = eventTag;

      document.getElementById('term-hero-name').textContent = '⚡ ' + heroName;
      document.getElementById('term-state-badge').textContent = '(' + badge + ')';
      document.getElementById('term-speech').textContent = '💬 ' + speech;
      document.getElementById('terminal-live-log').textContent = '→ Event [' + eventTag + '] → ' + heroName + ': ' + speech;

      // Recolor animated SVG sprites in both surfaces
      if (color) {
        const dHero = document.getElementById('desktop-hero-sprite');
        const tHero = document.getElementById('term-hero-sprite');
        if (dHero) {
          dHero.querySelectorAll('rect:not([fill="#151311"]):not([fill="#e7e1de"])').forEach(r => r.setAttribute('fill', color));
        }
        if (tHero) {
          tHero.querySelectorAll('rect:not([fill="#151311"]):not([fill="#e7e1de"])').forEach(r => r.setAttribute('fill', color));
        }
      }

      const dSquad = document.getElementById('desktop-squad-sprite');
      const tSquad = document.getElementById('term-squad-sprite');
      if (showSquad) {
        if (dSquad) dSquad.classList.remove('hidden');
        if (tSquad) tSquad.classList.remove('hidden');
      } else {
        if (dSquad) dSquad.classList.add('hidden');
        if (tSquad) tSquad.classList.add('hidden');
      }
    }

    function setTargetEvent(eventTag, slotId) {
      activeTargetEvent = eventTag;
      activeTargetSlotId = slotId;
      document.getElementById('target-event-label').textContent = eventTag;
      // Scroll gently to gallery so user can pick
      document.getElementById('sprite-gallery').scrollIntoView({ behavior: 'smooth' });
    }

    function assignCompanion(name, color, slug) {
      currentAssignments[activeTargetEvent] = name;
      const slot = document.getElementById(activeTargetSlotId);
      if (slot) slot.textContent = name;
      document.getElementById('term-prompt-cmd').textContent = '/hero event ' + activeTargetEvent + ' ' + (slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      selectSequenceStep(0, activeTargetEvent, 'EQUIPPED', name + ' assigned to ' + activeTargetEvent, name, color, false);
      showToast('Assigned ' + name + ' to [' + activeTargetEvent + ']!');
    }

    function renderDynamicGallery(items) {
      const grid = document.getElementById('gallery-grid');
      if (!grid) return;
      grid.innerHTML = '';

      if (items.length === 0) {
        grid.innerHTML = '<div class="col-span-4 p-8 text-center text-on-surface-variant font-mono">No matching sprites found in Spriters Resource catalog.</div>';
        return;
      }

      items.forEach(hero => {
        const card = document.createElement('article');
        card.className = 'gallery-card bg-surface-container border border-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-colors duration-state-change cursor-pointer';
        card.setAttribute('data-cat', hero.category);

        card.innerHTML = \`
          <div class="flex items-center justify-between">
            <span class="font-mono text-mono-sm text-primary">#\${hero.assetId || 'SPRITE'}</span>
            <span class="font-label text-label-sm text-outline truncate max-w-[130px]">\${hero.series || 'Custom'}</span>
          </div>
          <div class="bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex items-center justify-center">
            <svg class="w-12 h-12 pixel-art" viewBox="0 0 16 16" aria-label="\${hero.name}">
              <rect x="5" y="2" width="6" height="4" fill="\${hero.color}"></rect>
              <rect x="6" y="3" width="4" height="2" fill="#151311"></rect>
              <rect x="4" y="6" width="8" height="5" fill="\${hero.color}"></rect>
              <rect x="6" y="6" width="4" height="4" fill="#e7e1de"></rect>
              <rect x="5" y="11" width="2" height="3" fill="\${hero.color}"></rect>
              <rect x="9" y="11" width="2" height="3" fill="\${hero.color}"></rect>
            </svg>
          </div>
          <div>
            <h3 class="font-title text-title-sm text-on-surface truncate">\${hero.name}</h3>
            <p class="font-body text-body-sm text-on-surface-variant truncate">\${hero.style || hero.section || 'Spriters Resource'}</p>
          </div>
          <div class="flex gap-gutter-xs">
            <button type="button" class="btn-assign flex-1 py-gutter-xs rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary">
              Assign Event
            </button>
            <button type="button" class="btn-cart px-gutter-sm py-gutter-xs rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary" data-in-cart="false">
              +
            </button>
          </div>
        \`;

        // Assign Event on click
        const assignBtn = card.querySelector('.btn-assign');
        assignBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          assignCompanion(hero.name, hero.color, hero.id || hero.assetId);
        });

        // Click whole card to preview
        card.addEventListener('click', () => {
          selectSequenceStep(0, activeTargetEvent, 'PREVIEW', 'Auditioning ' + hero.name, hero.name, hero.color, false);
        });

        // Cart toggle
        const cartBtn = card.querySelector('.btn-cart');
        cartBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleCartItem(cartBtn, hero.name);
        });

        grid.appendChild(card);
      });
    }

    let activeFilterCat = 'all';
    function filterGallery(cat, btn) {
      activeFilterCat = cat;
      document.querySelectorAll('.gallery-tab').forEach(t => {
        t.className = 'gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface';
      });
      btn.className = 'gallery-tab px-gutter-md py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm';

      applyFilters();
    }

    let searchQuery = '';
    function filterGallerySearch(query) {
      searchQuery = query.toLowerCase().trim();
      applyFilters();
    }

    function applyFilters() {
      const filtered = FULL_CATALOG.filter(hero => {
        if (activeFilterCat !== 'all' && hero.category !== activeFilterCat) return false;
        if (!searchQuery) return true;
        return (
          hero.name.toLowerCase().includes(searchQuery) ||
          (hero.series && hero.series.toLowerCase().includes(searchQuery)) ||
          (hero.assetId && hero.assetId.includes(searchQuery)) ||
          (hero.style && hero.style.toLowerCase().includes(searchQuery))
        );
      });
      renderDynamicGallery(filtered);
    }

    function copyInstallCmd() {
      const cmd = 'claude plugin marketplace add parjanyaacoder/claude-hero-mod && claude plugin install claude-hero';
      navigator.clipboard.writeText(cmd).catch(() => {});
      const lbl = document.getElementById('copy-hero-label');
      if (lbl) {
        lbl.textContent = 'Copied!';
        setTimeout(() => { lbl.textContent = 'Copy'; }, 1500);
      }
      showToast('Copied CLI install command to clipboard!');
    }

    function toggleCartItem(btn, name) {
      const inCart = btn.getAttribute('data-in-cart') === 'true';
      const card = btn.closest('.gallery-card');
      if (inCart) {
        btn.setAttribute('data-in-cart', 'false');
        btn.textContent = '+';
        btn.className = 'btn-cart px-gutter-sm py-gutter-xs rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary';
        if (card) {
          card.classList.remove('border-primary');
          card.classList.add('border-outline-variant');
        }
      } else {
        btn.setAttribute('data-in-cart', 'true');
        btn.textContent = '✓';
        btn.className = 'btn-cart px-gutter-sm py-gutter-xs rounded bg-primary-container text-on-primary-container font-label text-label-sm hover:bg-primary';
        if (card) {
          card.classList.add('border-primary');
          card.classList.remove('border-outline-variant');
        }
      }
      const count = document.querySelectorAll('[data-in-cart="true"]').length;
      const hCount = document.getElementById('header-cart-count');
      const bCount = document.getElementById('cart-bar-count');
      if (hCount) hCount.textContent = count;
      if (bCount) bCount.textContent = count;
    }

    function showToast(msg) {
      let toast = document.getElementById('app-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'app-toast';
        toast.className = 'fixed bottom-6 right-6 bg-primary-container text-on-primary-container px-4 py-2 rounded-lg font-mono text-mono-sm shadow-xl z-50 transition-opacity duration-200 opacity-0 pointer-events-none';
        document.body.appendChild(toast);
      }
      toast.textContent = msg;
      toast.classList.remove('opacity-0');
      toast.classList.add('opacity-100');
      setTimeout(() => {
        toast.classList.remove('opacity-100');
        toast.classList.add('opacity-0');
      }, 2500);
    }

    // Save configuration directly to Claude Code (~/.claude/claude_hero_events.json) or download JSON
    async function savePackConfig() {
      const payload = {
        assignments: currentAssignments,
        updatedAt: new Date().toISOString(),
      };
      try {
        const res = await fetch('/api/save-event-map', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          showToast('✅ Saved event loadout to ~/.claude/claude_hero_events.json!');
          return;
        }
      } catch {}

      // Fallback: download JSON
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'claude_hero_events.json';
      a.click();
      showToast('⬇️ Downloaded claude_hero_events.json for Claude Code!');
    }

    // Initialize gallery with all 66+ Spriters Resource assets on load
    window.addEventListener('DOMContentLoaded', () => {
      renderDynamicGallery(FULL_CATALOG);

      // Make cart bar button trigger smooth scroll to event loadout
      const cartLink = document.querySelector('a[href="../claude-hero-cart/ClaudeHeroCart.html"]');
      if (cartLink) {
        cartLink.href = '#event-loadout';
        cartLink.addEventListener('click', (e) => {
          e.preventDefault();
          document.getElementById('event-loadout').scrollIntoView({ behavior: 'smooth' });
        });
      }
      const bCartLink = document.querySelector('a[href*="claude-hero-cart"]');
      if (bCartLink) {
        bCartLink.href = '#event-loadout';
        bCartLink.addEventListener('click', (e) => {
          e.preventDefault();
          document.getElementById('event-loadout').scrollIntoView({ behavior: 'smooth' });
        });
      }
    });
  </script>
`

// Replace the script tag at the bottom with enhancedScript
const scriptStartIdx = rawHtml.lastIndexOf('<script>')
let finalHtml = rawHtml
if (scriptStartIdx !== -1) {
  finalHtml = rawHtml.slice(0, scriptStartIdx) + enhancedScript + '\n</body></html>'
} else {
  finalHtml = rawHtml.replace('</body></html>', enhancedScript + '\n</body></html>')
}

// 4. Update Hero section to fill the entire screen (full viewport height) and remove dividing lines between sections
finalHtml = finalHtml.replace(
  '<header class="sticky top-0 z-30 bg-surface border-b border-outline-variant">',
  '<header class="sticky top-0 z-30 bg-surface/90 backdrop-blur-md">'
)

// Make hero section take the entire viewport page
finalHtml = finalHtml.replace(
  /<section id="top" class="border-b border-outline-variant bg-surface-container-lowest">[\s\S]*?<\/section>/,
  `<section id="top" class="min-h-[calc(100vh-68px)] flex flex-col justify-center items-center bg-surface-container-lowest px-page-margin py-12 relative">
      <div class="max-w-5xl w-full mx-auto text-center flex flex-col items-center gap-gutter-lg my-auto">
        <div class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-surface-container border border-outline-variant">
          <span class="w-2 h-2 rounded-full bg-success"></span>
          <span class="font-mono text-mono-sm text-on-surface-variant">v1.0 Plugin Release</span>
          <span class="text-outline">•</span>
          <span class="font-mono text-mono-sm text-primary">100% Free &amp; Open Source</span>
        </div>

        <h1 class="font-display text-display-lg text-on-surface text-balance max-w-3xl" data-design-text-token="display-lg">
          Give your Claude Code a pixel companion on every <span class="text-primary italic">tool call.</span>
        </h1>

        <p class="font-body text-body-md text-on-surface-variant text-pretty max-w-2xl" data-design-text-token="body-md">
          Choose your favorite spriters from 66+ characters across 36 classic series and assign them to Claude Code lifecycle events — morph on session start, patrol while thinking, summon subagents, and fire victory finishers.
        </p>

        <!-- CLI Install Command Bar -->
        <div class="w-full max-w-2xl bg-surface-container border border-outline-variant rounded-md px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md shadow-lg">
          <div class="flex items-center gap-gutter-sm min-w-0">
            <span class="font-mono text-mono-sm text-primary">$</span>
            <code class="font-mono text-mono-sm text-on-surface truncate" data-design-text-token="mono-sm">claude plugin marketplace add parjanyaacoder/claude-hero-mod &amp;&amp; claude plugin install claude-hero</code>
          </div>
          <button type="button" onclick="copyInstallCmd()" class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary transition-colors duration-state-change whitespace-nowrap">
            <span class="material-symbols-outlined text-body-sm" aria-hidden="true">content_copy</span>
            <span id="copy-hero-label">Copy</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-gutter-md">
          <a href="#claude-desktop-demo" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary-container text-on-primary-container font-label text-label-lg hover:bg-primary hover:text-on-primary transition-colors duration-state-change shadow-md">
            <span class="material-symbols-outlined text-body-md" aria-hidden="true">play_circle</span>
            <span data-design-text-token="label-lg">Audition Live Demo</span>
          </a>
          <a href="#sprite-gallery" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-highest transition-colors duration-state-change">
            <span class="material-symbols-outlined text-body-md" aria-hidden="true">grid_view</span>
            <span data-design-text-token="label-lg">Browse 66+ Spriters</span>
          </a>
        </div>
      </div>

      <div class="mt-auto pt-6 text-center">
        <a href="#claude-desktop-demo" class="inline-flex flex-col items-center gap-1 text-outline hover:text-primary transition-colors duration-state-change text-xs font-mono">
          <span>Explore Live Simulation</span>
          <span class="material-symbols-outlined animate-bounce text-sm">keyboard_arrow_down</span>
        </a>
      </div>
    </section>`
)

// Remove dividing lines between all sections
finalHtml = finalHtml.replaceAll('class="border-t border-outline-variant bg-surface-container-lowest"', 'class="bg-surface-container-lowest"')
finalHtml = finalHtml.replaceAll('class="border-t border-outline-variant bg-surface"', 'class="bg-surface"')

// Write to studio/index.html and root index.html
writeFileSync(join(ROOT, 'studio', 'index.html'), finalHtml, 'utf8')
writeFileSync(join(ROOT, 'index.html'), finalHtml, 'utf8')

console.log('✅ Successfully built Stitch UI with 66+ Spriters Resource assets into studio/index.html and index.html!')
