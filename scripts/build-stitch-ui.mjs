import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// 1. Read stitch_ui/code.html
const rawHtml = readFileSync(join(ROOT, 'stitch_ui', 'code.html'), 'utf8')

// 2. Read all built-in pack manifests from packs/
const packManifests = {}
if (existsSync(join(ROOT, 'packs'))) {
  const packDirs = readdirSync(join(ROOT, 'packs'))
  for (const dir of packDirs) {
    const manifestPath = join(ROOT, 'packs', dir, 'manifest.json')
    if (existsSync(manifestPath)) {
      try {
        packManifests[dir] = JSON.parse(readFileSync(manifestPath, 'utf8'))
      } catch (err) {
        console.warn(`Could not parse ${manifestPath}:`, err.message)
      }
    }
  }
}

function getPackFrames(packId, stateName) {
  const m = packManifests[packId]
  if (!m) return []
  const frames = m.states?.[stateName]?.frames || []
  return frames.map(f => {
    let svg = f.svgRight || ''
    if (svg && !svg.includes('class=')) {
      svg = svg.replace('<svg ', '<svg class="w-full h-full pixel-art" ')
    }
    return svg
  }).filter(Boolean)
}

function getPackActions(packId) {
  const idle = getPackFrames(packId, 'idle')
  const walk = getPackFrames(packId, 'walk')
  const work = getPackFrames(packId, 'work')
  const finisher = getPackFrames(packId, 'finisher')
  const think = getPackFrames(packId, 'think')

  return {
    idle: idle.length > 0 ? idle : walk,
    walk: walk.length > 0 ? walk : idle,
    work: work.length > 0 ? work : walk,
    finisher: finisher.length > 0 ? finisher : walk,
    think: think.length > 0 ? think : idle,
  }
}

function rect(x, y, w, h, fill) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
}

function generateSentaiFrames(h) {
  const suit = h.color || '#dc2626'
  const name = (h.name || '').toLowerCase()
  const series = (h.series || '').toLowerCase()
  let crest = null
  let chest = 'white'
  let cape = false
  let visorAccent = '#facc15'

  if (name.includes('ao') || name.includes('blue') || name.includes('cobalt')) {
    crest = 'arrow'
    if (series.includes('goranger') || series.includes('gorenger')) cape = true
  } else if (name.includes('ki') || name.includes('yellow') || name.includes('amber')) {
    crest = 'round'
    if (series.includes('goranger') || series.includes('gorenger')) cape = true
  } else if (name.includes('mido') || name.includes('green') || name.includes('emerald')) {
    crest = 'boomerang'
    if (series.includes('goranger') || series.includes('gorenger')) cape = true
  } else if (name.includes('momo') || name.includes('pink') || name.includes('rose')) {
    crest = 'heart'
    if (series.includes('goranger') || series.includes('gorenger')) cape = true
  } else if (name.includes('akaranger')) {
    crest = 'heart'
    cape = true
  } else if (name.includes('star') || name.includes('oh red')) {
    crest = 'star'
  } else if (name.includes('zenkaiser')) {
    chest = 'rainbow'
  } else if (name.includes('momotaro')) {
    crest = 'topknot'
  } else if (name.includes('kuwagata')) {
    crest = 'antlers'
  } else if (name.includes('ryuu')) {
    crest = 'dragon'
  } else if (name.includes('vul eagle') || name.includes('red hawk')) {
    crest = 'wings'
  } else if (name.includes('green ranger')) {
    chest = 'dragon-shield'
  }

  const renderFrame = (legL_x, legL_y, legR_x, legR_y, armL_y, armR_y, aura) => {
    let out = `<svg class="w-full h-full pixel-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 18" shape-rendering="crispEdges">`
    if (aura) {
      out += rect(2, 2, 20, 15, 'rgba(250, 204, 21, 0.25)')
    }
    if (cape) {
      out += rect(5, 7, 2, 7, '#f8fafc') + rect(17, 7, 2, 7, '#f8fafc')
    }
    if (crest === 'antlers') {
      out += rect(7, 1, 2, 4, '#facc15') + rect(15, 1, 2, 4, '#facc15')
    } else if (crest === 'dragon') {
      out += rect(8, 2, 2, 3, '#facc15') + rect(14, 2, 2, 3, '#facc15')
    } else if (crest === 'topknot') {
      out += rect(11, 2, 2, 3, '#0f172a') + rect(10, 2, 4, 1, '#f43f5e')
    } else if (crest === 'wings') {
      out += rect(6, 4, 3, 2, '#facc15') + rect(15, 4, 3, 2, '#facc15')
    }
    // Helmet
    out += rect(8, 4, 8, 5, suit)
    if (crest === 'star') {
      out += rect(10, 5, 4, 2, '#facc15') + rect(11, 4, 2, 4, '#facc15')
    } else if (crest === 'arrow') {
      out += rect(9, 5, 6, 1, visorAccent) + rect(10, 6, 4, 1, visorAccent) + rect(11, 7, 2, 1, visorAccent)
    } else if (crest === 'heart') {
      out += rect(9, 5, 2, 2, visorAccent) + rect(13, 5, 2, 2, visorAccent) + rect(10, 6, 4, 1, visorAccent)
    } else if (crest === 'boomerang') {
      out += rect(9, 5, 2, 2, visorAccent) + rect(13, 5, 2, 2, visorAccent) + rect(11, 6, 2, 1, visorAccent)
    } else if (crest === 'round') {
      out += rect(9, 5, 6, 2, '#0f172a') + rect(10, 5, 1, 1, '#f8fafc') + rect(13, 5, 1, 1, '#f8fafc')
    } else {
      out += rect(9, 5, 6, 2, '#0f172a') + rect(9, 5, 6, 1, visorAccent)
    }
    out += rect(10, 7, 4, 2, '#cbd5e1')
    // Torso
    out += rect(7, 9, 10, 4, suit)
    if (chest === 'rainbow') {
      out += rect(10, 9, 1, 4, '#ef4444') + rect(11, 9, 1, 4, '#facc15') + rect(12, 9, 1, 4, '#10b981') + rect(13, 9, 1, 4, '#3b82f6')
    } else if (chest === 'dragon-shield') {
      out += rect(7, 9, 10, 3, '#f59e0b') + rect(10, 9, 4, 3, '#10b981') + rect(11, 10, 2, 2, '#facc15')
    } else {
      out += rect(10, 9, 4, 3, '#f8fafc')
    }
    // Arms
    out += rect(5, armL_y, 2, 3, suit) + rect(17, armR_y, 2, 3, suit)
    out += rect(5, armL_y + 2, 2, 2, '#f8fafc') + rect(17, armR_y + 2, 2, 2, '#f8fafc')
    // Belt
    out += rect(8, 13, 8, 1, '#f8fafc') + rect(11, 13, 2, 1, '#facc15')
    // Legs
    out += rect(legL_x, legL_y, 3, 2, suit) + rect(legR_x, legR_y, 3, 2, suit)
    out += rect(legL_x, legL_y + 2, 3, 2, '#f8fafc') + rect(legR_x, legR_y + 2, 3, 2, '#f8fafc')
    out += `</svg>`
    return out
  }

  return {
    idle: [renderFrame(8, 14, 13, 14, 10, 10, false), renderFrame(8, 14, 13, 14, 9, 9, false)],
    walk: [
      renderFrame(7, 14, 14, 14, 9, 11, false),
      renderFrame(8, 14, 13, 14, 10, 10, false),
      renderFrame(9, 14, 12, 14, 11, 9, false),
      renderFrame(8, 14, 13, 14, 10, 10, false),
    ],
    work: [renderFrame(7, 14, 13, 14, 7, 7, true), renderFrame(8, 14, 14, 14, 9, 7, true)],
    finisher: [renderFrame(8, 14, 13, 14, 6, 6, true)],
    think: [renderFrame(8, 14, 13, 14, 10, 8, false)],
  }
}

function generateVillainFrames(h) {
  const name = (h.name || '').toLowerCase()
  let skin = h.color || '#9333ea'
  let armor = '#1e293b'

  if (name.includes('madam woe')) {
    skin = '#7c3aed'
    armor = '#0284c7'
  } else if (name.includes('cyclopsis')) {
    skin = '#dc2626'
    armor = '#334155'
  } else if (name.includes('minotaur')) {
    skin = '#991b1b'
    armor = '#475569'
  } else if (name.includes('mutitus')) {
    skin = '#15803d'
    armor = '#0f172a'
  } else if (name.includes('scorpitron')) {
    skin = '#b45309'
    armor = '#78350f'
  }

  const renderFrame = (legL_x, legR_x, armY, aura) => {
    let out = `<svg class="w-full h-full pixel-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 18" shape-rendering="crispEdges">`
    if (aura) {
      out += rect(2, 2, 20, 15, 'rgba(147, 51, 234, 0.25)')
    }
    // Horns
    out += rect(6, 2, 2, 4, '#e2e8f0') + rect(16, 2, 2, 4, '#e2e8f0')
    // Head
    out += rect(8, 4, 8, 5, skin)
    // Eyes
    out += rect(9, 6, 2, 1, '#ef4444') + rect(13, 6, 2, 1, '#ef4444')
    // Jaws / Mask
    out += rect(9, 7, 6, 2, armor)
    // Torso & Spikes
    out += rect(5, armY, 14, 5, armor)
    out += rect(9, armY + 1, 6, 3, skin)
    out += rect(11, armY + 1, 2, 3, '#f59e0b')
    // Legs & Claws
    out += rect(legL_x, 14, 4, 3, armor) + rect(legR_x, 14, 4, 3, armor)
    out += rect(legL_x - 1, 17, 5, 1, '#0f172a') + rect(legR_x, 17, 5, 1, '#0f172a')
    out += `</svg>`
    return out
  }

  return {
    idle: [renderFrame(7, 13, 9, false), renderFrame(7, 13, 8, false)],
    walk: [renderFrame(6, 14, 9, false), renderFrame(7, 13, 8, false), renderFrame(8, 12, 9, false), renderFrame(7, 13, 8, false)],
    work: [renderFrame(7, 13, 7, true), renderFrame(7, 13, 8, true)],
    finisher: [renderFrame(7, 13, 6, true)],
    think: [renderFrame(7, 13, 9, false)],
  }
}

function generateZordFrames(h) {
  const name = (h.name || '').toLowerCase()
  let main = '#f8fafc'
  let accent = '#f59e0b'
  let dark = '#0f172a'

  if (name.includes('ninja') || name.includes('shogun')) {
    main = '#dc2626'
    accent = '#facc15'
    dark = '#1e293b'
  }

  const renderFrame = (legY, aura) => {
    let out = `<svg class="w-full h-full pixel-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 18" shape-rendering="crispEdges">`
    if (aura) {
      out += rect(2, 1, 20, 16, 'rgba(245, 158, 11, 0.25)')
    }
    // Shoulder Cannons
    out += rect(4, 2, 3, 6, dark) + rect(17, 2, 3, 6, dark)
    out += rect(5, 1, 1, 2, accent) + rect(18, 1, 1, 2, accent)
    // Mecha Head
    out += rect(8, 3, 8, 5, main)
    out += rect(10, 2, 4, 2, accent) // Golden crest
    out += rect(9, 5, 6, 2, '#38bdf8') // Visor
    out += rect(10, 7, 4, 1, accent)
    // Heavy Armored Chest
    out += rect(6, 8, 12, 6, main)
    out += rect(9, 9, 6, 4, dark)
    out += rect(11, 10, 2, 2, accent) // Power Core
    // Massive Treads / Boots
    out += rect(6, legY, 5, 4, dark) + rect(13, legY, 5, 4, dark)
    out += rect(5, legY + 3, 6, 1, accent) + rect(13, legY + 3, 6, 1, accent)
    out += `</svg>`
    return out
  }

  return {
    idle: [renderFrame(14, false), renderFrame(13, false)],
    walk: [renderFrame(14, false), renderFrame(13, false), renderFrame(14, false), renderFrame(13, false)],
    work: [renderFrame(13, true), renderFrame(12, true)],
    finisher: [renderFrame(12, true)],
    think: [renderFrame(14, false)],
  }
}

// 3. Featured Legends & Anime
const featuredLegends = [
  {
    id: 'goku',
    assetId: '009001',
    name: 'Son Goku',
    style: 'Arcade / SNES Pixel Fighter',
    section: 'Dragon Ball Z',
    series: 'Anime & Manga Legends',
    year: 1993,
    category: 'anime',
    featured: true,
    color: '#ea580c',
    signatureMove: '⚡ Kamehameha Surge',
    actions: getPackActions('goku'),
    svg: getPackActions('goku').walk[0] || getPackActions('goku').idle[0],
    url: 'https://www.spriters-resource.com/snes/dbz/',
  },
  {
    id: 'doraemon',
    assetId: '009002',
    name: 'Doraemon',
    style: '22nd-Century Robotic Cat',
    section: 'Doraemon: Nobita and the Birth of Japan',
    series: 'Anime & Manga Legends',
    year: 1992,
    category: 'anime',
    featured: true,
    color: '#0284c7',
    signatureMove: '🔔 4D Anywhere Door',
    actions: getPackActions('doraemon'),
    svg: getPackActions('doraemon').walk[0] || getPackActions('doraemon').idle[0],
    url: 'https://www.spriters-resource.com/snes/doraemon/',
  },
  {
    id: 'tom-cat',
    assetId: '009003',
    name: 'Tom Cat',
    style: 'MGM Classic Cartoon Spritesheet',
    section: 'Tom and Jerry: The Movie',
    series: 'Anime & Cartoons',
    year: 1993,
    category: 'anime',
    featured: true,
    color: '#64748b',
    signatureMove: '😼 Mousetrap Blitz',
    actions: getPackActions('tom-cat'),
    svg: getPackActions('tom-cat').walk[0] || getPackActions('tom-cat').idle[0],
    url: 'https://www.spriters-resource.com/genesis/tomandjerry/',
  },
  {
    id: 'jerry-mouse',
    assetId: '009004',
    name: 'Jerry Mouse',
    style: 'Speedy Cheese Patrol Spritesheet',
    section: 'Tom and Jerry',
    series: 'Anime & Cartoons',
    year: 1993,
    category: 'anime',
    featured: true,
    color: '#b45309',
    signatureMove: '🧀 Cheese Dash Heist',
    actions: getPackActions('jerry-mouse'),
    svg: getPackActions('jerry-mouse').walk[0] || getPackActions('jerry-mouse').idle[0],
    url: 'https://www.spriters-resource.com/snes/tomandjerry/',
  },
  {
    id: 'super-mario',
    assetId: '001042',
    name: 'Super Mario',
    style: 'Classic 8-Bit Platformer',
    section: 'Super Mario Bros.',
    series: 'Nintendo Classics',
    year: 1985,
    category: 'classics',
    featured: true,
    color: '#ef4444',
    signatureMove: '🍄 Super Star Leap',
    actions: getPackActions('super-mario'),
    svg: getPackActions('super-mario').walk[0] || getPackActions('super-mario').idle[0],
    url: 'https://www.spriters-resource.com/nes/supermariobros/',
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
    featured: true,
    color: '#0284c7',
    signatureMove: '🌀 Supersonic Spin Dash',
    actions: getPackActions('sonic-speed'),
    svg: getPackActions('sonic-speed').walk[0] || getPackActions('sonic-speed').idle[0],
    url: 'https://www.spriters-resource.com/genesis/sonic1/',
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
    featured: true,
    color: '#0284c7',
    signatureMove: '💥 Mega Buster Charge',
    actions: getPackActions('mega-man'),
    svg: getPackActions('mega-man').walk[0] || getPackActions('mega-man').idle[0],
    url: 'https://www.spriters-resource.com/nes/megaman2/',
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
    color: '#10b981',
    signatureMove: '🟢 High Flutter Jump',
    actions: getPackActions('luigi'),
    svg: getPackActions('luigi').walk[0] || getPackActions('luigi').idle[0],
    url: 'https://www.spriters-resource.com/snes/supermarioworld/',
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
    color: '#f59e0b',
    signatureMove: '🚁 Twin-Tail Flight',
    actions: getPackActions('tails-flyer'),
    svg: getPackActions('tails-flyer').walk[0] || getPackActions('tails-flyer').idle[0],
    url: 'https://www.spriters-resource.com/genesis/sonic2/',
  },
  {
    id: 'arachnid-hero',
    assetId: '007701',
    name: 'Arachnid Hero',
    style: 'Web-Slinging Wallcrawler',
    section: 'Spider-Man Arcade',
    series: 'Marvel & Comics',
    year: 1991,
    category: 'classics',
    color: '#dc2626',
    signatureMove: '🕸️ Web Strike Flip',
    actions: getPackActions('arachnid-hero'),
    svg: getPackActions('arachnid-hero').walk[0] || getPackActions('arachnid-hero').idle[0],
    url: 'https://www.spriters-resource.com/arcade/spiderman/',
  },
  {
    id: 'iron-vanguard',
    assetId: '007702',
    name: 'Iron Vanguard',
    style: 'Armored Repulsor Avenger',
    section: 'Marvel Super Heroes',
    series: 'Marvel & Comics',
    year: 1995,
    category: 'classics',
    color: '#f59e0b',
    signatureMove: '⚡ Unibeam Cannon',
    actions: getPackActions('iron-vanguard'),
    svg: getPackActions('iron-vanguard').walk[0] || getPackActions('iron-vanguard').idle[0],
    url: 'https://www.spriters-resource.com/arcade/msh/',
  },
  {
    id: 'thunder-god',
    assetId: '007703',
    name: 'Thunder God',
    style: 'Mjolnir Lightning Master',
    section: 'Marvel Super Heroes',
    series: 'Marvel & Comics',
    year: 1995,
    category: 'classics',
    color: '#0284c7',
    signatureMove: '⚡ Mjolnir Thunderstrike',
    actions: getPackActions('thunder-god'),
    svg: getPackActions('thunder-god').walk[0] || getPackActions('thunder-god').idle[0],
    url: 'https://www.spriters-resource.com/arcade/msh/',
  },
]

// 4. Read 66-asset Spriters Resource catalog
const catalog66 = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'spriters-catalog.json'), 'utf8'))

function getHeroColor(item) {
  const n = (item.name || '').toLowerCase()
  const c = item.category
  if (c === 'villain') {
    if (n.includes('ooze')) return '#9333ea'
    if (n.includes('rita')) return '#a855f7'
    if (n.includes('woe')) return '#7c3aed'
    return '#dc2626'
  }
  if (c === 'zord') return '#f59e0b'
  if (n.includes('blue') || n.includes('ao') || n.includes('cobalt')) return '#2563eb'
  if (n.includes('green') || n.includes('mido') || n.includes('emerald')) return '#16a34a'
  if (n.includes('yellow') || n.includes('ki') || n.includes('amber')) return '#eab308'
  if (n.includes('pink') || n.includes('momo') || n.includes('rose')) return '#ec4899'
  if (n.includes('black') || n.includes('shadow')) return '#334155'
  if (n.includes('white') || n.includes('astral') || n.includes('zenkaiser')) return '#f8fafc'
  return '#dc2626'
}

const mappedCatalog66 = catalog66.map(item => {
  const color = getHeroColor(item)
  const category = item.category === 'hero' || item.category === 'team'
    ? 'sentai'
    : (item.category === 'zord' ? 'zords' : (item.category === 'villain' ? 'villains' : 'sentai'))

  const n = item.name.toLowerCase()
  let matchedPackId = null

  if (n.includes('akaranger')) matchedPackId = 'akaranger'
  else if (n.includes('deka red') || n.includes('spd red')) matchedPackId = 'deka-red'
  else if (n.includes('deka blue')) matchedPackId = 'deka-blue'
  else if (n.includes('shinken red')) matchedPackId = 'shinken-red'
  else if (n.includes('gokai red')) matchedPackId = 'gokai-red'
  else if (n.includes('ginga red')) matchedPackId = 'ginga-red'
  else if (n.includes('bun red')) matchedPackId = 'bun-red'
  else if (n.includes('lupin red')) matchedPackId = 'lupin-red'
  else if (n.includes('zyuoh eagle')) matchedPackId = 'zyuoh-eagle'
  else if (n.includes('lord zedd')) matchedPackId = 'lord-zedd'
  else if (n.includes('rita repulsa')) matchedPackId = 'rita-repulsa'
  else if (n.includes('ivan ooze')) matchedPackId = 'ivan-ooze'
  else if (n.includes('tyrannosaurus dinozord')) matchedPackId = 'tyrannosaurus-dinozord'
  else if (n.includes('green ranger') && !item.style?.includes('Mario')) matchedPackId = 'emerald-ranger'
  else if (n.includes('tyranno ranger')) matchedPackId = 'crimson-ranger'

  let actions = null
  if (matchedPackId) {
    actions = getPackActions(matchedPackId)
  }

  if (!actions) {
    if (category === 'villains') {
      actions = generateVillainFrames({ ...item, color })
    } else if (category === 'zords') {
      actions = generateZordFrames({ ...item, color })
    } else {
      actions = generateSentaiFrames({ ...item, color })
    }
  }

  const defaultSvg = actions.walk[0] || actions.idle[0]

  return {
    ...item,
    id: matchedPackId || `hero-${item.assetId}`,
    color,
    category,
    signatureMove: category === 'villains' ? '⚡ Evil Dark Surge' : (category === 'zords' ? '🤖 Mega Fusion Roar' : '⚔️ Ranger Strike Form'),
    actions,
    svg: defaultSvg,
  }
})

// Full catalog: Featured Legends & Anime first, followed by Spriters Resource catalog
const fullCatalog = [
  ...featuredLegends,
  ...mappedCatalog66,
]

// 5. Enhanced script for the portal with continuous activity animation engine & large sprites
const enhancedScript = `
  <style>
    @keyframes retro-activity-bob {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-3px); }
    }
    .animate-sprite-activity {
      animation: retro-activity-bob 0.44s steps(2, end) infinite;
    }
    .pixel-art {
      shape-rendering: crispEdges;
      image-rendering: pixelated;
    }
  </style>

  <script>
    const FULL_CATALOG = ${JSON.stringify(fullCatalog, null, 2)};

    let activeTargetEvent = 'session.start';
    let activeTargetSlotId = 'slot-session-start';
    let currentGlobalActivity = 'walk'; // Default active walking & patrol!
    let globalFrameTick = 0;

    // Current event assignments with famous companions
    const currentAssignments = {
      'session.start': 'Son Goku',
      'turn.start': 'Doraemon',
      'turn.start > 8s': 'Tom Cat',
      'tool.call: Bash': 'Sonic Speedster',
      'tool.call: Edit': 'Super Mario',
      'isError: true': 'Lord Zedd',
      'turn.complete': 'Jerry Mouse',
    };

    function switchGlobalActivity(act, btn) {
      currentGlobalActivity = act;
      document.querySelectorAll('.act-btn').forEach(b => {
        b.className = 'act-btn px-3 py-1.5 text-xs font-mono font-medium bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors';
      });
      if (btn) {
        btn.className = 'act-btn px-3 py-1.5 text-xs font-mono font-medium bg-primary-container text-on-primary-container border border-primary shadow-sm transition-colors';
      }
      // Update badge on all cards
      const labelMap = {
        walk: 'Active Walk',
        work: 'Combat Action',
        finisher: 'Victory Cheer',
        think: 'Thinking',
        idle: 'Standing Idle'
      };
      document.querySelectorAll('.card-act-badge').forEach(badge => {
        badge.textContent = labelMap[act] || act;
      });
      // Force frame update immediately
      updateAllCardFrames();
      showToast('Switched companions activity to [' + (labelMap[act] || act) + ']');
    }

    function updateAllCardFrames() {
      globalFrameTick++;
      const cards = document.querySelectorAll('.gallery-card');
      cards.forEach(card => {
        const heroId = card.getAttribute('data-hero-id');
        const hero = FULL_CATALOG.find(h => (h.id || h.assetId) === heroId);
        if (!hero || !hero.actions) return;
        const frames = hero.actions[currentGlobalActivity] || hero.actions.walk || hero.actions.idle;
        if (!frames || frames.length === 0) return;
        const currentSvg = frames[globalFrameTick % frames.length];
        const container = card.querySelector('.sprite-anim-container');
        if (container && container.innerHTML !== currentSvg) {
          container.innerHTML = currentSvg;
        }
      });
    }

    // Continuous 4.5 FPS frame cycling for alive companions
    setInterval(updateAllCardFrames, 220);

    function triggerHeroAction(hero, card) {
      if (!hero || !hero.actions) return;
      const workFrames = hero.actions.finisher || hero.actions.work || hero.actions.walk;
      const actionSvg = workFrames[0] || hero.svg;

      // Pulse visual on card
      const stageBox = card.querySelector('.sprite-stage-box');
      if (stageBox) {
        stageBox.classList.add('ring-2', 'ring-primary', 'shadow-lg');
        setTimeout(() => stageBox.classList.remove('ring-2', 'ring-primary', 'shadow-lg'), 600);
      }
      const container = card.querySelector('.sprite-anim-container');
      if (container) container.innerHTML = actionSvg;

      selectSequenceStep(0, activeTargetEvent, 'ACTION', hero.signatureMove || ('Unleashed ' + hero.name), hero.name, hero.color, false, actionSvg);
      showToast(hero.name + ': ' + (hero.signatureMove || 'Action Triggered!'));
    }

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

    function selectSequenceStep(index, eventTag, badge, speech, heroName, color, showSquad, heroSvg) {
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

      const activeNameEl = document.getElementById('seq-active-name');
      const activeEventEl = document.getElementById('seq-active-event');
      if (activeNameEl) activeNameEl.textContent = heroName;
      if (activeEventEl) activeEventEl.textContent = eventTag;

      const dName = document.getElementById('desktop-hero-name');
      const dBadge = document.getElementById('desktop-state-badge');
      const dSpeech = document.getElementById('desktop-speech');
      const dTag = document.getElementById('desktop-event-tag');
      if (dName) dName.textContent = heroName;
      if (dBadge) dBadge.textContent = '(' + badge + ')';
      if (dSpeech) dSpeech.textContent = speech;
      if (dTag) dTag.textContent = eventTag;

      const tName = document.getElementById('term-hero-name');
      const tBadge = document.getElementById('term-state-badge');
      const tSpeech = document.getElementById('term-speech');
      const tLog = document.getElementById('terminal-live-log');
      if (tName) tName.textContent = '⚡ ' + heroName;
      if (tBadge) tBadge.textContent = '(' + badge + ')';
      if (tSpeech) tSpeech.textContent = '💬 ' + speech;
      if (tLog) tLog.textContent = '→ Event [' + eventTag + '] → ' + heroName + ': ' + speech;

      // Update simulation sprites with actual authentic SVG
      if (heroSvg) {
        const dHero = document.getElementById('desktop-hero-sprite');
        const tHero = document.getElementById('term-hero-sprite');
        if (dHero) dHero.innerHTML = heroSvg;
        if (tHero) tHero.innerHTML = heroSvg;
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
      const lbl = document.getElementById('target-event-label');
      if (lbl) lbl.textContent = eventTag;
      const g = document.getElementById('sprite-gallery');
      if (g) g.scrollIntoView({ behavior: 'smooth' });
    }

    function assignCompanion(name, color, slug, svg) {
      currentAssignments[activeTargetEvent] = name;
      const slot = document.getElementById(activeTargetSlotId);
      if (slot) slot.textContent = name;
      const promptCmd = document.getElementById('term-prompt-cmd');
      if (promptCmd) promptCmd.textContent = '/hero event ' + activeTargetEvent + ' ' + (slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
      selectSequenceStep(0, activeTargetEvent, 'EQUIPPED', name + ' assigned to ' + activeTargetEvent, name, color, false, svg);
      showToast('Assigned ' + name + ' to [' + activeTargetEvent + ']!');
    }

    function renderDynamicGallery(items) {
      const grid = document.getElementById('gallery-grid');
      if (!grid) return;
      grid.innerHTML = '';

      if (items.length === 0) {
        grid.innerHTML = '<div class="col-span-4 p-8 text-center text-on-surface-variant font-mono">No matching sprites found in catalog.</div>';
        return;
      }

      items.forEach(hero => {
        const card = document.createElement('article');
        card.className = 'gallery-card bg-surface-container border border-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-primary transition-all duration-state-change cursor-pointer';
        card.setAttribute('data-cat', hero.category);
        card.setAttribute('data-hero-id', hero.id || hero.assetId);

        const badgeHtml = hero.featured ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container font-mono uppercase tracking-wider font-semibold">Legend</span>' : '';

        card.innerHTML = \`
          <div class="flex items-center justify-between">
            <span class="font-mono text-mono-sm text-primary">#\${hero.assetId || 'SPRITE'}</span>
            <span class="font-label text-label-sm text-outline truncate max-w-[130px]">\${hero.series || 'Custom'}</span>
          </div>

          <!-- Large Animated Sprite Stage -->
          <div class="sprite-stage-box bg-surface-container-lowest border border-outline-variant rounded-lg flex flex-col items-center justify-center h-44 overflow-hidden relative group/stage hover:border-primary transition-all duration-200">
            <div class="w-32 h-28 flex items-center justify-center transform scale-[2.7] group-hover/stage:scale-[3.1] transition-transform duration-200 select-none pointer-events-none">
              <div class="sprite-anim-container w-full h-full flex items-center justify-center animate-sprite-activity">
                \${hero.svg || '<div class="font-mono text-xs text-outline">Pixel Sprite</div>'}
              </div>
            </div>

            <!-- Live Action Badge on Card -->
            <div class="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
              <span class="card-act-badge text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-container-high/90 text-on-surface-variant backdrop-blur-sm border border-outline-variant/60 uppercase tracking-wider">
                Active Walk
              </span>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/90 text-on-primary opacity-0 group-hover/stage:opacity-100 transition-opacity">
                Audition
              </span>
            </div>
          </div>

          <!-- Hero Name & Details -->
          <div>
            <div class="flex items-center justify-between gap-1 mb-1">
              <h3 class="font-title text-title-sm text-on-surface truncate font-semibold">\${hero.name}</h3>
              \${badgeHtml}
            </div>
            <p class="font-body text-body-sm text-on-surface-variant truncate">\${hero.style || hero.section || 'Spriters Resource'}</p>
          </div>

          <!-- Signature Move Button -->
          <button type="button" class="btn-play-move w-full py-1.5 px-2 rounded bg-surface-container-high border border-outline-variant text-primary hover:border-primary hover:bg-primary-container hover:text-on-primary-container font-mono text-xs flex items-center justify-center gap-1.5 transition-colors duration-state-change">
            <span class="material-symbols-outlined text-xs" aria-hidden="true">play_arrow</span>
            <span class="truncate">\${hero.signatureMove || 'Perform Action'}</span>
          </button>

          <!-- Assign and Cart Buttons -->
          <div class="flex gap-gutter-xs">
            <button type="button" class="btn-assign flex-1 py-gutter-xs rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary">
              Assign Event
            </button>
            <button type="button" class="btn-cart px-gutter-sm py-gutter-xs rounded bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary hover:text-primary" data-in-cart="false">
              +
            </button>
          </div>
        \`;

        // Play Move button
        const moveBtn = card.querySelector('.btn-play-move');
        moveBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          triggerHeroAction(hero, card);
        });

        // Assign Event on click
        const assignBtn = card.querySelector('.btn-assign');
        assignBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          assignCompanion(hero.name, hero.color, hero.id || hero.assetId, hero.svg);
        });

        // Click whole card to preview
        card.addEventListener('click', () => {
          triggerHeroAction(hero, card);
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
        if (activeFilterCat === 'featured') {
          if (!hero.featured) return false;
        } else if (activeFilterCat !== 'all' && hero.category !== activeFilterCat) {
          return false;
        }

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

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'claude_hero_events.json';
      a.click();
      showToast('⬇️ Downloaded claude_hero_events.json for Claude Code!');
    }

    window.addEventListener('DOMContentLoaded', () => {
      renderDynamicGallery(FULL_CATALOG);

      if (FULL_CATALOG.length > 0) {
        const topHero = FULL_CATALOG[0];
        selectSequenceStep(0, 'session.start', 'EQUIPPED', 'Son Goku ready for action!', topHero.name, topHero.color, false, topHero.svg);
      }

      const cartLink = document.querySelector('a[href="../claude-hero-cart/ClaudeHeroCart.html"]');
      if (cartLink) {
        cartLink.href = '#event-loadout';
        cartLink.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.getElementById('event-loadout');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        });
      }
      const bCartLink = document.querySelector('a[href*="claude-hero-cart"]');
      if (bCartLink) {
        bCartLink.href = '#event-loadout';
        bCartLink.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.getElementById('event-loadout');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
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

// 6. Update Header & Navigation
finalHtml = finalHtml.replace(
  '<header class="sticky top-0 z-30 bg-surface border-b border-outline-variant">',
  '<header class="sticky top-0 z-30 bg-surface/90 backdrop-blur-md">'
)
finalHtml = finalHtml.replaceAll('66+ Spriters', '80+ Spriters')
finalHtml = finalHtml.replaceAll('Browse 66+ Spriters', 'Browse 80+ Spriters')

// 7. Make Hero section full viewport height without dividing borders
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
          Choose your favorite spriters from 80+ legendary characters (Son Goku, Doraemon, Tom &amp; Jerry, Super Mario, Sonic, Sentai Rangers &amp; more) and assign them to Claude Code lifecycle events.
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
            <span data-design-text-token="label-lg">Browse 80+ Spriters</span>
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

// 8. Update Gallery Section: Category Filter Buttons, Activity Bar & Search
const targetChips = `<!-- Category Filter Chips -->
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" onclick="filterGallery(&#39;all&#39;, this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">All Sprites (66)</button>
          <button type="button" onclick="filterGallery(&#39;sentai&#39;, this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Sentai &amp; Rangers</button>
          <button type="button" onclick="filterGallery(&#39;classics&#39;, this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Nintendo &amp; Sega</button>
          <button type="button" onclick="filterGallery(&#39;villains&#39;, this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Villains</button>
          <button type="button" onclick="filterGallery(&#39;zords&#39;, this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Zords &amp; Mecha</button>
        </div>`

const newFilterChips = `<!-- Category Filter Chips -->
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" onclick="filterGallery('all', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">All Sprites (80+)</button>
          <button type="button" onclick="filterGallery('featured', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">★ Featured Legends</button>
          <button type="button" onclick="filterGallery('anime', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Anime &amp; Cartoons</button>
          <button type="button" onclick="filterGallery('classics', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Nintendo &amp; Sega</button>
          <button type="button" onclick="filterGallery('sentai', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Sentai &amp; Rangers</button>
          <button type="button" onclick="filterGallery('villains', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Villains</button>
          <button type="button" onclick="filterGallery('zords', this)" class="gallery-tab px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-on-surface">Zords &amp; Mecha</button>
        </div>

        <!-- Global Activity & Action Switcher Bar -->
        <div class="flex flex-wrap items-center justify-between gap-gutter-sm bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-sm px-gutter-md mt-2">
          <div class="flex flex-wrap items-center gap-gutter-sm">
            <span class="font-mono text-xs text-primary flex items-center gap-1 font-semibold">
              <span class="material-symbols-outlined text-sm animate-spin text-primary" style="animation-duration: 3s;">autorenew</span>
              Live Activity:
            </span>
            <div class="inline-flex rounded shadow-sm border border-outline-variant overflow-hidden" role="group">
              <button type="button" onclick="switchGlobalActivity('walk', this)" class="act-btn px-3 py-1 text-xs font-mono font-medium bg-primary-container text-on-primary-container border-r border-primary transition-colors">
                🏃 Walk &amp; Patrol
              </button>
              <button type="button" onclick="switchGlobalActivity('work', this)" class="act-btn px-3 py-1 text-xs font-mono font-medium bg-surface-container text-on-surface-variant border-r border-outline-variant hover:text-on-surface transition-colors">
                ⚔️ Attack / Tool Call
              </button>
              <button type="button" onclick="switchGlobalActivity('finisher', this)" class="act-btn px-3 py-1 text-xs font-mono font-medium bg-surface-container text-on-surface-variant border-r border-outline-variant hover:text-on-surface transition-colors">
                🏆 Victory Cheer
              </button>
              <button type="button" onclick="switchGlobalActivity('think', this)" class="act-btn px-3 py-1 text-xs font-mono font-medium bg-surface-container text-on-surface-variant border-r border-outline-variant hover:text-on-surface transition-colors">
                🤔 Ponder &amp; Think
              </button>
              <button type="button" onclick="switchGlobalActivity('idle', this)" class="act-btn px-3 py-1 text-xs font-mono font-medium bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors">
                🧘 Idle
              </button>
            </div>
          </div>
          <div class="flex items-center gap-2 font-mono text-xs text-outline">
            <span class="w-2 h-2 rounded-full bg-success animate-ping"></span>
            <span>Sprite Engine: 4.5 FPS cycling</span>
          </div>
        </div>`

finalHtml = finalHtml.replace(targetChips, newFilterChips)
finalHtml = finalHtml.replace(
  'placeholder="Search Deka, Mario, Zedd, Gokai..."',
  'placeholder="Search Goku, Doraemon, Tom, Jerry, Mario, Sonic, Deka, Zedd..."'
)

// 9. Remove dividing lines between sections
finalHtml = finalHtml.replaceAll('class="border-t border-outline-variant bg-surface-container-lowest"', 'class="bg-surface-container-lowest"')
finalHtml = finalHtml.replaceAll('class="border-t border-outline-variant bg-surface"', 'class="bg-surface"')

// 10. Write to studio/index.html and root index.html
writeFileSync(join(ROOT, 'studio', 'index.html'), finalHtml, 'utf8')
writeFileSync(join(ROOT, 'index.html'), finalHtml, 'utf8')

console.log(`✅ Successfully built Stitch UI with ${fullCatalog.length} authentic Spriters Resource & Anime assets with live activity engine into studio/index.html and index.html!`)
