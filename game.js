/* Mosslight — a vine-swinging grove adventure. Original game, no dependencies. */
(function () {
  'use strict';

  /* ============================================================
     Constants, helpers, worlds
     ============================================================ */

  const TAU = Math.PI * 2;
  const SAVE_KEY = 'mosslight-save-v1';
  const LEVEL_COUNT = 1200;
  const CHAPTER_SIZE = 30;
  const DEATH_Y = 772;
  const GRAV = 1420;
  const MAX_ROPE = 322;
  const MIN_ROPE = 62;
  const REEL = 88;
  const PUMP = 152;
  const MAX_SPEED = 940;
  const SUB = 1 / 120;
  const UI_FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
  const DISPLAY_FONT = '"Palatino Linotype", "Book Antiqua", Georgia, serif';

  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  function hash01(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rgbCache = {};
  function hexRgb(hex) {
    if (rgbCache[hex]) return rgbCache[hex];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    const out = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache[hex] = out;
    return out;
  }
  function rgba(hex, a) {
    const c = hexRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function fmtTime(sec) {
    if (sec < 60) return sec.toFixed(1) + 's';
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return m + ':' + s.toFixed(1).padStart(4, '0');
  }

  const THEMES = [
    {
      key: 'hollow',
      sky: ['#05131f', '#0a2735', '#15494a'],
      hillFar: '#0c2b39', hillMid: '#0a202f', hillNear: '#071925',
      tree: '#05151f', treeRim: 'rgba(124,245,196,0.22)', canopy: '#0a2b2d',
      moon: '#fff0c8', moonGlow: '#ffd27a', moonHalo: 'rgba(255,205,120,0.22)',
      accent: '#7cf5c4', accent2: '#ffd36e', enemy: '#ff7f9e',
      mist: '#103e3d', platformTop: '#2a8064', platformSide: '#0d3437', star: '#d8fff0',
    },
    {
      key: 'wilds',
      sky: ['#160e2c', '#462143', '#a15345'],
      hillFar: '#3d1f42', hillMid: '#2a1636', hillNear: '#1a1028',
      tree: '#150e25', treeRim: 'rgba(255,200,140,0.24)', canopy: '#2c1838',
      moon: '#ffe7b0', moonGlow: '#ff9a66', moonHalo: 'rgba(255,160,110,0.28)',
      accent: '#ffd36e', accent2: '#ff9a8a', enemy: '#ff6f9b',
      mist: '#3a1a34', platformTop: '#8a5a3a', platformSide: '#2b1830', star: '#ffe9d0',
    },
    {
      key: 'reach',
      sky: ['#060a24', '#18194d', '#3b2c70'],
      hillFar: '#22225a', hillMid: '#171745', hillNear: '#0e0f32',
      tree: '#090b28', treeRim: 'rgba(185,195,255,0.26)', canopy: '#1c1a54',
      moon: '#eef2ff', moonGlow: '#a9b8ff', moonHalo: 'rgba(150,165,255,0.32)',
      accent: '#bcc8ff', accent2: '#ffa3d4', enemy: '#ff6f9b',
      mist: '#2a235e', platformTop: '#5a5aa8', platformSide: '#171844', star: '#e5e9ff',
    },
  ];

  const CHAPTER_DEFS = [
    ['Dewdrop Hollow', 'Where the first fireflies wake.'],
    ['Lantern Wilds', 'Amber dusk and tangled vines.'],
    ['Moonpetal Reach', 'The first gate beneath the moon.'],
    ['Fernwhisper Fen', 'Soft fronds keep a silver secret.'],
    ['Emberglow Hollow', 'Warm sparks drift on the evening air.'],
    ['Asterwind Vale', 'Starlight rides the restless breeze.'],
    ['Mossbell Grove', 'Tiny bells ring as Pip swings past.'],
    ['Cinderleaf Chase', 'Golden leaves race through the dusk.'],
    ['Starwillow Drift', 'Long branches sway beneath the stars.'],
    ['Glimmerreed Marsh', 'Fireflies dance above the quiet water.'],
    ['Honeythorn Hollow', 'Sweet blossoms hide sharp thorns.'],
    ['Nightlily Basin', 'Pale petals open under the moon.'],
    ['Thistledown Rise', 'Fluffy seeds float up toward the peaks.'],
    ['Saffron Boughs', 'Sunset colors cling to every branch.'],
    ['Silverveil Glade', 'Moonmist wraps the ancient trunks.'],
    ['Cloverlight Meadow', 'Four-leaf lanterns glow in the grass.'],
    ['Copperpetal Ridge', 'Russet blooms crown the windy ridge.'],
    ['Dreamroot Deep', 'Old roots hum a sleepy tune.'],
    ['Pebblebrook Bend', 'Clear water chatters over smooth stones.'],
    ['Maple Dusk', 'Red leaves glow in the fading light.'],
    ['Pearlspore Grotto', 'Luminous spores fill a hidden cave.'],
    ['Willow Wisp Woods', 'Pale lights flicker between the trees.'],
    ['Apricot Canopy', 'Soft gold light drips from the leaves.'],
    ['Moonfern Marches', 'Silver ferns stretch to the horizon.'],
    ['Bumblebloom Bower', 'Busy wings hum through the blossoms.'],
    ['Golden Thicket', 'Sunlit vines weave a tangled maze.'],
    ['Cloudpetal Peak', 'Flowers drift high above the mist.'],
    ['Rainsong Grove', 'Every leaf keeps the rhythm of the rain.'],
    ['Foxglove Fandango', 'Tall bells sway in a lively dance.'],
    ['Starloom Summit', 'The highest gate shines overhead.'],
    ['Mushroom Mere', 'Glowing caps ring the still pool.'],
    ['Amber Antler Grove', 'Warm antlers catch the last light.'],
    ['Lullaby Lagoon', 'Gentle waves hum beneath the moon.'],
    ['Brambleglow Wilds', 'Bright berries light the thorny path.'],
    ['Cinnamon Canopy', 'Spiced dusk settles on the boughs.'],
    ['Whisperwind Wastes', 'Cold gusts carry moonlit secrets.'],
    ['Firefly Frost', 'Tiny sparks glint on frozen leaves.'],
    ['Mistmoss Manor', 'An old garden keeps its lanterns lit.'],
    ['Halcyon Hollow', 'A calm haven below the silver moon.'],
    ['Heartwood Eternal', 'The last grove, where all light begins.'],
  ];
  const CHAPTER_COUNT = Math.ceil(LEVEL_COUNT / CHAPTER_SIZE);
  const CHAPTERS = CHAPTER_DEFS.map((def, i) => {
    const from = i * CHAPTER_SIZE + 1;
    return {
      no: i + 1, name: def[0], blurb: def[1],
      from, to: Math.min(LEVEL_COUNT, from + CHAPTER_SIZE - 1),
      theme: i === CHAPTER_COUNT - 1 ? 2 : i % 3,
    };
  });

  const LEGACY_LEVEL_NAMES = [
    'First Light', 'Dewdrop Waltz', 'Fern & Feather', 'Firefly Fandango', 'The Long Moss',
    'Lanterns Away', 'Petal Drift', 'Amber Arc', 'Twilight Tangle', 'The Listening Tree',
    'Moonpetal Gate', 'Starlit Canopy', 'Silver Spore', 'Nightbloom', 'Heartwood',
  ];

  // Every later grove gets a unique name from shuffled word pairs.
  const LEVEL_NAMES = (function () {
    const names = LEGACY_LEVEL_NAMES.slice();
    const heads = [
      'Amber', 'Mossy', 'Silver', 'Hidden', 'Whispering', 'Golden', 'Twilit', 'Frosted',
      'Velvet', 'Drowsy', 'Laughing', 'Quiet', 'Wandering', 'Starlit', 'Honeyed', 'Emerald',
      'Misty', 'Crimson', 'Pale', 'Wild', 'Gentle', 'Shady', 'Sunken', 'Glimmering',
      'Ancient', 'Drifting', 'Sleepy', 'Bright', 'Moonlit', 'Dewy', 'Shimmering', 'Secret',
      'Dancing', 'Soft', 'Faraway', 'Little', 'Brave', 'Tender', 'Windswept', 'Blooming',
    ];
    const tails = [
      'Hollow', 'Waltz', 'Feather', 'Fandango', 'Moss', 'Lantern', 'Petal', 'Arc', 'Tangle', 'Tree',
      'Gate', 'Canopy', 'Spore', 'Bloom', 'Heartwood', 'Path', 'Glade', 'Bough', 'Fern', 'Brook',
      'Chime', 'Nook', 'Riddle', 'Ribbon', 'Crown', 'Cradle', 'Echo', 'Thicket', 'Beacon', 'Dream',
    ];
    const pool = [];
    for (const head of heads) {
      for (const tail of tails) {
        if (head === tail) continue;
        const name = head + ' ' + tail;
        if (names.indexOf(name) === -1) pool.push(name);
      }
    }
    const rng = mulberry32(0x51f15e);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    for (let i = 0; names.length < LEVEL_COUNT && i < pool.length; i++) names.push(pool[i]);
    return names;
  })();

  const TIPS = [
    'Press and hold to catch the first vine · let go to fly',
    'Release on the forward upswing for a longer leap',
    'Golden fireflies add glow · chain them for a ×5 multiplier',
    'Thorn pods cost one heart and reset your chain',
    'Hold early · a vine catches you as soon as it is in reach',
    'Three hearts and every firefly earn three stars',
  ];

  const WIN_TITLES = ['The grove wakes.', 'A bright new path.', 'Light finds a way.', 'The vines sing.', 'Lanterns alight.'];

  function chapterOf(levelNo) {
    const lv = clamp(Math.round(Number(levelNo) || 1), 1, LEVEL_COUNT);
    return CHAPTERS[clamp(Math.floor((lv - 1) / CHAPTER_SIZE), 0, CHAPTERS.length - 1)];
  }
  function chapterIndex(levelNo) {
    return CHAPTERS.indexOf(chapterOf(levelNo));
  }

  function buildLevel(num) {
    const lv = clamp(Math.round(Number(num) || 1), 1, LEVEL_COUNT);
    const rng = mulberry32((0x9e3779b1 ^ (lv * 7919) ^ 0x51f15e) >>> 0);
    const ch = chapterOf(lv);
    const theme = THEMES[ch.theme];
    const prog = (lv - 1) / (LEVEL_COUNT - 1);
    const rise = Math.pow(prog, 0.62);
    const start = { x: 170, y: 556 };
    const spacing = lerp(196, 158, rise) + (rng() - 0.5) * 10;
    const anchorCount = 8 + Math.round(rise * 20);
    const gaps = anchorCount - 1;
    const phase = rng() * TAU;

    const anchors = [];
    anchors.push({ x: start.x + spacing * 0.62, y: 398 });
    for (let i = 1; i < anchorCount; i++) {
      const prev = anchors[i - 1];
      const gap = spacing * (0.9 + rng() * 0.22);
      let y = 360 + Math.sin(i * 1.12 + phase + 0.5) * lerp(58, 84, rise) + (rng() - 0.5) * 36;
      y = clamp(y, lerp(262, 228, rise), lerp(452, 432, rise));
      y = clamp(y, prev.y - 128, prev.y + 128);
      anchors.push({ x: prev.x + gap, y });
    }

    const last = anchors[anchors.length - 1];
    const gate = {
      x: last.x + spacing * 0.98,
      y: clamp(last.y - lerp(10, 40, rise) + (rng() - 0.5) * 50, 290, 410),
    };

    // Fireflies sit along the lower arc of each vine gap.
    const targetFlies = gaps + 1 + Math.round(rise * 5);
    const fireflies = [];
    for (let i = 0; i < gaps; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      const t = 0.3 + rng() * 0.4;
      fireflies.push({
        x: lerp(a.x, b.x, t) + (rng() - 0.5) * 20,
        y: clamp(lerp(a.y, b.y, t) + 105 + rng() * 65, a.y + 80, 600),
        phase: rng() * TAU,
        got: false,
      });
    }
    const extraOffsets = [-58, 48, -92, 40, -40];
    let guard = 0;
    while (fireflies.length < targetFlies && guard < 300) {
      guard++;
      const gi = Math.floor(rng() * gaps);
      const a = anchors[gi];
      const b = anchors[gi + 1];
      const x = lerp(a.x, b.x, 0.25 + rng() * 0.5) + (rng() - 0.5) * 30;
      const y = clamp(lerp(a.y, b.y, 0.5) + 105 + extraOffsets[fireflies.length % extraOffsets.length] + (rng() - 0.5) * 16, 255, 614);
      let okay = true;
      for (const f of fireflies) {
        if (Math.hypot(f.x - x, f.y - y) < 30) { okay = false; break; }
      }
      if (okay) fireflies.push({ x, y, phase: rng() * TAU, got: false });
    }
    const totalFlies = fireflies.length;

    // Thorn pods drift in the middle of later gaps.
    const hazards = [];
    const hazardCount = lv <= 2 ? 0 : clamp(1 + Math.floor(rise * 9), 1, 10);
    if (hazardCount > 0 && gaps >= 5) {
      const firstGap = 2;
      const lastGap = gaps - 2;
      const span = Math.max(1, lastGap - firstGap);
      for (let h = 0; h < hazardCount; h++) {
        let gi = firstGap + Math.round(((h + 0.5) / hazardCount) * span) + Math.floor((rng() - 0.5) * 2);
        gi = clamp(gi, firstGap, lastGap);
        const a = anchors[gi];
        const b = anchors[gi + 1];
        const axis = h % 2 === 0 ? 'y' : 'x';
        const amp = axis === 'y' ? 28 + rng() * 22 : 22 + rng() * 20;
        const hz = {
          x: lerp(a.x, b.x, 0.5 + (rng() - 0.5) * 0.22),
          y: clamp(lerp(a.y, b.y, 0.5) + 104 + rng() * 48, 360, 585),
          axis, amp, speed: 0.85 + rng() * 0.55 + rise * 0.3, phase: rng() * TAU, r: 21, cx: 0, cy: 0,
        };
        hz.cx = hz.x + (axis === 'x' ? Math.sin(hz.phase) * amp : 0);
        hz.cy = hz.y + (axis === 'y' ? Math.sin(hz.phase) * amp : 0);
        hazards.push(hz);
      }
    }

    const life = 9 + gaps * 1.55 + rise * 4;
    return {
      id: lv, name: LEVEL_NAMES[lv - 1], chapter: ch, chapterIndex: ch.theme, theme,
      start, anchors, fireflies, hazards, gate, spacing, anchorCount, gaps,
      totalFlies, par: Math.round(life), seed: lv * 97 + 13,
    };
  }

  /* ============================================================
     Save data
     ============================================================ */

  let save = { unlocked: 1, levels: {}, muted: false };

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;
      const unlocked = clamp(Math.floor(Number(data.unlocked) || 1), 1, LEVEL_COUNT);
      const levels = {};
      if (data.levels && typeof data.levels === 'object') {
        for (const key of Object.keys(data.levels)) {
          const lv = Number(key);
          const info = data.levels[key];
          if (!Number.isInteger(lv) || lv < 1 || lv > LEVEL_COUNT || !info) continue;
          levels[lv] = {
            stars: clamp(Math.floor(Number(info.stars) || 1), 1, 3),
            bestScore: Math.max(0, Math.floor(Number(info.bestScore) || 0)),
            bestTime: Math.max(0, Number(info.bestTime) || 0),
            bestFlies: clamp(Math.floor(Number(info.bestFlies) || 0), 0, 99),
          };
        }
      }
      save = { unlocked, levels, muted: data.muted === true };
    } catch (err) { /* storage can be blocked */ }
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* ignore */ }
  }

  function solvedCount() { return Object.keys(save.levels).length; }
  function totalStars() { return Object.keys(save.levels).reduce((sum, k) => sum + save.levels[k].stars, 0); }
  function totalBest() { return Object.keys(save.levels).reduce((sum, k) => sum + save.levels[k].bestScore, 0); }
  function nextUnsolved() {
    for (let lv = 1; lv <= LEVEL_COUNT; lv++) {
      if (lv <= save.unlocked && !save.levels[lv]) return lv;
    }
    return null;
  }

  loadSave();

  /* ============================================================
     Sound: glassy Web Audio effects + gentle generative music
     ============================================================ */

  let debugSilent = false;

  const Sound = (function () {
    let ac = null, master = null, sfxBus = null, musicBus = null, pluckBus = null;
    let enabled = !save.muted;
    let noiseBuf = null;
    let musicTimer = null, nextMusicAt = 0, musicStep = 0, musicMood = 0;

    const MOODS = [
      {
        chords: [[146.83, 220, 369.99], [123.47, 185, 293.66], [98, 146.83, 246.94], [110, 164.81, 220, 277.18]],
        scale: [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 987.77],
      },
      {
        chords: [[87.31, 130.81, 174.61, 220], [146.83, 220, 349.23], [116.54, 174.61, 293.66], [130.81, 196, 220, 329.63]],
        scale: [349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5],
      },
      {
        chords: [[164.81, 246.94, 415.3], [138.59, 207.65, 329.63], [110, 164.81, 277.18], [123.47, 185, 246.94, 311.13]],
        scale: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25, 739.99, 830.61, 987.77],
      },
    ];
    const PATTERNS = [
      [[0.08, 2, 0.8], [0.66, 4, 0.62], [1.28, 5, 0.7], [1.86, 6, 0.5]],
      [[0.2, 0, 0.6], [0.78, 2, 0.72], [1.22, 3, 0.58], [2.02, 4, 0.5]],
      [[0.1, 5, 0.7], [0.6, 4, 0.55], [1.2, 2, 0.66], [1.76, 3, 0.6], [2.1, 5, 0.4]],
      [[0.36, 1, 0.62], [0.94, 3, 0.7], [1.5, 5, 0.64]],
    ];

    function ensure() {
      if (!enabled || debugSilent) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ac = new AC();
          master = ac.createGain();
          master.gain.value = 0.85;
          master.connect(ac.destination);
          sfxBus = ac.createGain();
          sfxBus.gain.value = 0.9;
          sfxBus.connect(master);
          musicBus = ac.createGain();
          musicBus.gain.value = 0.42;
          musicBus.connect(master);
          pluckBus = ac.createGain();
          pluckBus.gain.value = 0.9;
          pluckBus.connect(musicBus);
          const delay = ac.createDelay(1.0);
          delay.delayTime.value = 0.36;
          const fb = ac.createGain();
          fb.gain.value = 0.26;
          const wet = ac.createGain();
          wet.gain.value = 0.22;
          pluckBus.connect(delay);
          delay.connect(fb);
          fb.connect(delay);
          delay.connect(wet);
          wet.connect(master);
        } catch (err) {
          ac = null;
          return null;
        }
        startMusicLoop();
      }
      if (ac.state === 'suspended') {
        try { ac.resume(); } catch (err) { /* ignore */ }
      }
      return ac;
    }

    function envelope(g, t0, vol, attack, dur) {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.max(0.005, attack));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    }

    function tone(freq, dur, opt) {
      opt = opt || {};
      const a = ensure();
      if (!a) return;
      const t0 = a.currentTime + (opt.delay || 0);
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = opt.type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (opt.slide) o.frequency.exponentialRampToValueAtTime(opt.slide, t0 + dur);
      envelope(g, t0, opt.vol || 0.08, opt.attack || 0.012, dur);
      o.connect(g);
      g.connect(opt.bus || sfxBus);
      o.start(t0);
      o.stop(t0 + dur + 0.06);
    }

    function noise(dur, vol, f0, f1) {
      const a = ensure();
      if (!a) return;
      try {
        if (!noiseBuf) {
          const len = Math.floor(a.sampleRate * 0.5);
          noiseBuf = a.createBuffer(1, len, a.sampleRate);
          const data = noiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        const src = a.createBufferSource();
        src.buffer = noiseBuf;
        const filter = a.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.8;
        const t0 = a.currentTime;
        filter.frequency.setValueAtTime(f0 || 900, t0);
        filter.frequency.exponentialRampToValueAtTime(f1 || 2200, t0 + dur);
        const g = a.createGain();
        envelope(g, t0, vol, 0.02, dur);
        src.connect(filter);
        filter.connect(g);
        g.connect(sfxBus);
        src.start(t0);
        src.stop(t0 + dur + 0.04);
      } catch (err) { /* ignore */ }
    }

    function musicTone(freq, t0, dur, vol, type, attack, bus) {
      if (!ac) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + (attack || 0.5));
      g.gain.setValueAtTime(Math.max(0.0002, vol), Math.max(t0 + (attack || 0.5) + 0.01, t0 + dur - 0.9));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(bus || musicBus);
      o.start(t0);
      o.stop(t0 + dur + 0.08);
    }

    function scheduleBar(t0) {
      const mood = MOODS[musicMood];
      const chord = mood.chords[musicStep % mood.chords.length];
      for (const f of chord) {
        musicTone(f, t0, 4.3, 0.03, 'sine', 1.1, musicBus);
        musicTone(f * 2, t0, 3.7, 0.007, 'triangle', 1.35, musicBus);
      }
      const pat = PATTERNS[musicStep % PATTERNS.length];
      for (const note of pat) {
        const f = mood.scale[note[1] % mood.scale.length];
        const at = t0 + note[0];
        musicTone(f, at, 1.0, 0.052 * note[2], 'sine', 0.012, pluckBus);
        musicTone(f * 2, at, 0.55, 0.012 * note[2], 'sine', 0.012, pluckBus);
      }
      musicStep++;
    }

    function scheduleMusic() {
      if (!enabled || !ac || ac.state !== 'running') return;
      if (!nextMusicAt || nextMusicAt < ac.currentTime - 0.6) nextMusicAt = ac.currentTime + 0.12;
      let guard = 0;
      while (nextMusicAt < ac.currentTime + 0.7 && guard < 3) {
        scheduleBar(Math.max(nextMusicAt, ac.currentTime + 0.05));
        nextMusicAt += 2.4;
        guard++;
      }
    }

    function startMusicLoop() {
      if (musicTimer) return;
      musicTimer = window.setInterval(scheduleMusic, 500);
      scheduleMusic();
    }

    return {
      unlock() { ensure(); },
      setEnabled(v) {
        enabled = !!v;
        if (ac && master) {
          try { master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ac.currentTime, 0.03); } catch (err) { /* ignore */ }
        }
        if (enabled) { ensure(); startMusicLoop(); }
      },
      setMood(i) {
        const m = clamp(i | 0, 0, MOODS.length - 1);
        if (m !== musicMood) { musicMood = m; musicStep = 0; nextMusicAt = 0; }
      },
      click() { tone(620, 0.06, { type: 'triangle', vol: 0.045, slide: 780 }); },
      miss() { tone(190, 0.1, { type: 'sine', vol: 0.035, slide: 140 }); },
      grab() {
        tone(250, 0.17, { type: 'triangle', vol: 0.085, slide: 540 });
        tone(900, 0.09, { type: 'sine', vol: 0.03, delay: 0.015, slide: 1180 });
      },
      release() {
        noise(0.2, 0.05, 800, 2600);
        tone(520, 0.15, { type: 'sine', vol: 0.042, slide: 920 });
      },
      collect(step, mult) {
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
        const f = scale[(step + (mult - 1) * 2) % scale.length];
        tone(f, 0.38, { type: 'sine', vol: 0.09 });
        tone(f * 2, 0.24, { type: 'sine', vol: 0.028, delay: 0.012 });
        if (mult > 1) tone(f * 1.5, 0.3, { type: 'triangle', vol: 0.035, delay: 0.05 });
      },
      hurt() {
        tone(190, 0.28, { type: 'sawtooth', vol: 0.07, slide: 72 });
        noise(0.22, 0.085, 280, 950);
      },
      fall() { tone(430, 0.52, { type: 'sine', vol: 0.065, slide: 110 }); },
      fail() {
        [329.63, 261.63, 196, 146.83].forEach((f, i) => tone(f, 0.55, { type: 'triangle', vol: 0.075, delay: i * 0.14 }));
      },
      win(stars, final) {
        const seq = final
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093]
          : [523.25, 659.25, 783.99, 1046.5, 1318.51];
        seq.forEach((f, i) => {
          tone(f, 0.85, { type: 'sine', vol: 0.1, delay: i * 0.09 });
          tone(f * 0.5, 0.95, { type: 'triangle', vol: 0.028, delay: i * 0.09 });
        });
        if (stars >= 3) tone(2093, 0.9, { type: 'sine', vol: 0.038, delay: 0.56 });
        if (final) {
          for (let i = 0; i < 5; i++) tone(1046.5 * Math.pow(1.122, i), 0.8, { type: 'sine', vol: 0.032, delay: 0.86 + i * 0.07 });
        }
      },
    };
  })();

  /* ============================================================
     DOM, viewport and runtime state
     ============================================================ */

  const dom = {
    app: $('app'), stage: $('stage'),
    hudScoreBox: $('hud-score-box'), hudNum: $('hud-num'), hudChapter: $('hud-chapter'), hudLevelName: $('hud-level-name'),
    hudScore: $('hud-score'), hudFlies: $('hud-flies'), hudHearts: $('hud-hearts'),
    btnHudMap: $('btn-hud-map'), btnHudSound: $('btn-hud-sound'), btnHudPause: $('btn-hud-pause'),
    banner: $('banner'), hint: $('hint'),
    screenMenu: $('screen-menu'), screenMap: $('screen-map'), chapters: $('chapters'), mapSummary: $('map-summary'), btnMapClose: $('btn-map-close'),
    mapChapter: $('map-chapter'), btnMapPrev: $('btn-map-prev'), btnMapNext: $('btn-map-next'), btnMapCurrent: $('btn-map-current'),
    btnMenuSound: $('btn-menu-sound'), btnContinue: $('btn-continue'), btnContinueMain: $('btn-continue-main'), btnContinueSub: $('btn-continue-sub'),
    btnOpenMap: $('btn-open-map'), btnOpenHow: $('btn-open-how'),
    statCleared: $('stat-cleared'), statStars: $('stat-stars'), statScore: $('stat-score'),
    menuProgress: $('menu-progress'), menuProgressWrap: $('menu-progress-wrap'),
    overlayPause: $('overlay-pause'), overlayWin: $('overlay-win'), overlayLost: $('overlay-lost'), overlayHow: $('overlay-how'),
    pauseNote: $('pause-note'), btnResume: $('btn-resume'), btnPauseRestart: $('btn-pause-restart'), btnPauseMap: $('btn-pause-map'),
    btnPauseHow: $('btn-pause-how'), btnPauseSound: $('btn-pause-sound'),
    winEyebrow: $('win-eyebrow'), winStars: $('win-stars'), winTitle: $('win-title'), winNote: $('win-note'),
    winBreakdown: $('win-breakdown'), winBadge: $('win-badge'), btnNext: $('btn-next'), btnWinReplay: $('btn-win-replay'), btnWinMap: $('btn-win-map'),
    lostStats: $('lost-stats'), btnRetry: $('btn-retry'), btnLostMap: $('btn-lost-map'), btnHowClose: $('btn-how-close'),
  };

  const canvas = dom.stage;
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, DPR = 1, SC = 1, viewW = 540, viewH = 800;
  let camX = 0, camY = 0;
  let clock = 0, lastTs = 0;

  const player = { x: 170, y: 556, vx: 0, vy: 0, rot: 0, r: 23 };

  let state = 'menu';        // menu | map | playing | paused | won | lost
  let modal = null;          // null | pause | win | lost | how
  let howReturn = 'menu';
  let currentLevel = 0;
  let mapChapter = 0;
  let level = null;
  let runId = 0;

  let playTime = 0;
  let started = false;
  let attached = false, attachedIdx = -1, ropeLen = 0;
  let checkpointIdx = -1;
  let lastReleaseIdx = -1, releaseLock = 0;
  let grabHeld = false, autoHold = false;
  let activePointer = null, spaceHeld = false;
  let hearts = 3, iFrames = 0;
  let chain = 0, multiplier = 1, flies = 0, score = 0;
  let trailTimer = 0, trail = [], fx = [];
  let anchorPulse = [];
  let shake = 0, hurtFlash = 0;
  let acc = 0;
  let debugGod = false;
  let winResult = null;
  let bannerTimer = null, hintTimer = null;

  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    SC = clamp(Math.min(H / 660, W / 540), 0.7, 1.35);
    viewW = W / SC;
    viewH = H / SC;
    if (level && state !== 'menu' && state !== 'map') snapCamera();
  }

  function updateCamera(dt, snap) {
    if (!level) return;
    const maxX = Math.max(0, level.gate.x + 270 - viewW);
    const tx = clamp(player.x - viewW * (viewW > 900 ? 0.36 : 0.34), 0, maxX);
    let ty;
    if (viewH > 1050) {
      ty = 320 - viewH / 2;
    } else {
      ty = player.y - viewH * 0.52 + clamp(player.vy, -520, 520) * 0.045;
      ty = clamp(ty, -200, Math.max(-200, 840 - viewH));
    }
    if (snap) {
      camX = tx; camY = ty;
    } else {
      const kx = 1 - Math.exp(-6.5 * dt);
      const ky = 1 - Math.exp(-4.5 * dt);
      camX += (tx - camX) * kx;
      camY += (ty - camY) * ky;
    }
  }

  function snapCamera() { updateCamera(0, true); }

  /* ============================================================
     Small UI services
     ============================================================ */

  function setView(v) { dom.app.dataset.view = v; }
  function setAccent(hex) { document.documentElement.style.setProperty('--accent', hex); }

  function blurActive() {
    const el = document.activeElement;
    if (el && el !== document.body && typeof el.blur === 'function') el.blur();
  }

  function bump(el) {
    if (!el) return;
    el.classList.remove('is-bumped');
    void el.offsetWidth;
    el.classList.add('is-bumped');
  }

  function showBanner(text, ms) {
    window.clearTimeout(bannerTimer);
    dom.banner.textContent = text;
    dom.banner.classList.add('show');
    bannerTimer = window.setTimeout(() => dom.banner.classList.remove('show'), ms || 2200);
  }
  function hideBanner() {
    window.clearTimeout(bannerTimer);
    dom.banner.classList.remove('show');
  }
  function showHint(text, ms) {
    window.clearTimeout(hintTimer);
    dom.hint.textContent = text;
    dom.hint.classList.add('show');
    hintTimer = window.setTimeout(() => dom.hint.classList.remove('show'), ms || 4800);
  }
  function hideHint() {
    window.clearTimeout(hintTimer);
    dom.hint.classList.remove('show');
  }

  function updateSoundUI() {
    const muted = !!save.muted;
    [dom.btnHudSound, dom.btnMenuSound, dom.btnPauseSound].forEach((btn) => {
      if (!btn) return;
      btn.dataset.muted = muted ? 'true' : 'false';
      btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
      btn.title = muted ? 'Sound is off (M)' : 'Sound (M)';
      if (btn === dom.btnPauseSound) btn.textContent = muted ? 'Sound: off' : 'Sound: on';
    });
  }

  function toggleSound() {
    save.muted = !save.muted;
    persist();
    Sound.setEnabled(!save.muted);
    updateSoundUI();
    if (!save.muted) Sound.click();
  }

  function updateHud() {
    if (!level) return;
    dom.hudNum.textContent = pad2(currentLevel);
    dom.hudChapter.textContent = level.chapter.name;
    dom.hudChapter.style.color = level.theme.accent;
    dom.hudLevelName.textContent = level.name;
    dom.hudScore.textContent = fmt(score);
    dom.hudFlies.textContent = flies + '/' + level.totalFlies;
    let html = '';
    for (let i = 0; i < 3; i++) html += '<span class="heart' + (i < hearts ? ' on' : '') + '">♥</span>';
    dom.hudHearts.innerHTML = html;
    dom.hudHearts.setAttribute('aria-label', hearts + ' of 3 hearts');
  }

  function updateMenu() {
    const solved = solvedCount();
    const stars = totalStars();
    const best = totalBest();
    dom.statCleared.textContent = fmt(solved) + ' / ' + fmt(LEVEL_COUNT);
    dom.statStars.textContent = fmt(stars) + ' / ' + fmt(LEVEL_COUNT * 3);
    dom.statScore.textContent = fmt(best);
    dom.menuProgress.style.width = ((solved / LEVEL_COUNT) * 100).toFixed(1) + '%';
    dom.menuProgressWrap.setAttribute('aria-valuenow', String(solved));

    const next = nextUnsolved();
    if (next) {
      const nm = LEVEL_NAMES[next - 1];
      const fresh = solved === 0 && next === 1;
      dom.btnContinueMain.textContent = fresh ? 'Begin the journey' : 'Continue the journey';
      dom.btnContinueSub.textContent = 'Grove ' + pad2(next) + ' · ' + nm;
      dom.btnContinue.dataset.next = String(next);
    } else if (solved >= LEVEL_COUNT) {
      dom.btnContinueMain.textContent = 'Replay the adventure';
      dom.btnContinueSub.textContent = 'All ' + fmt(LEVEL_COUNT) + ' groves are aglow';
      dom.btnContinue.dataset.next = '1';
    } else {
      dom.btnContinueMain.textContent = 'Continue the journey';
      dom.btnContinueSub.textContent = 'Grove ' + pad2(save.unlocked) + ' · ' + LEVEL_NAMES[save.unlocked - 1];
      dom.btnContinue.dataset.next = String(save.unlocked);
    }
  }

  const overlayEls = () => [dom.overlayPause, dom.overlayWin, dom.overlayLost, dom.overlayHow];
  const overlayFocus = { pause: 'btnResume', win: 'btnNext', lost: 'btnRetry', how: 'btnHowClose' };

  function hideOverlays() {
    overlayEls().forEach((el) => { el.hidden = true; });
    modal = null;
  }

  function showOverlay(name) {
    overlayEls().forEach((el) => { el.hidden = true; });
    modal = name;
    const el = $('overlay-' + name);
    if (el) el.hidden = false;
    window.setTimeout(() => {
      if (modal !== name) return;
      const focusEl = $(overlayFocus[name]);
      if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (err) { focusEl.focus(); } }
    }, 50);
  }

  function openHow() {
    if (state !== 'paused' && state !== 'menu') return;
    howReturn = state === 'paused' ? 'pause' : 'menu';
    hideOverlays();
    showOverlay('how');
  }

  function closeHow() {
    if (modal !== 'how') return;
    if (howReturn === 'pause' && state === 'paused') {
      hideOverlays();
      showOverlay('pause');
    } else {
      hideOverlays();
    }
  }

  /* ============================================================
     Screens and level flow
     ============================================================ */

  function resetRuntime() {
    playTime = 0; started = false;
    attached = false; attachedIdx = -1; ropeLen = 0; checkpointIdx = -1;
    lastReleaseIdx = -1; releaseLock = 0;
    grabHeld = false; autoHold = false; activePointer = null; spaceHeld = false;
    hearts = 3; iFrames = 0; chain = 0; multiplier = 1; flies = 0; score = 0;
    trailTimer = 0; trail = []; fx = [];
    anchorPulse = new Array(level.anchors.length).fill(0);
    shake = 0; hurtFlash = 0; acc = 0; debugGod = false; winResult = null;
    player.x = level.start.x; player.y = level.start.y; player.vx = 0; player.vy = 0; player.rot = 0; player.r = 23;
    for (const f of level.fireflies) f.got = false;
    for (const h of level.hazards) {
      h.cx = h.x + (h.axis === 'x' ? Math.sin(h.phase) * h.amp : 0);
      h.cy = h.y + (h.axis === 'y' ? Math.sin(h.phase) * h.amp : 0);
    }
    dom.stage.classList.remove('is-grabbing');
  }

  function startLevel(num) {
    const lv = clamp(Math.round(Number(num) || 1), 1, LEVEL_COUNT);
    runId++;
    hideOverlays(); hideBanner(); hideHint();
    dom.screenMenu.hidden = true;
    dom.screenMap.hidden = true;
    currentLevel = lv;
    level = buildLevel(lv);
    resetRuntime();
    state = 'playing';
    setView('playing');
    setAccent(level.theme.accent);
    Sound.setMood(level.chapterIndex);
    snapCamera();
    updateHud();
    updateSoundUI();
    blurActive();
    render();
    showBanner('Grove ' + pad2(lv) + ' · ' + level.name, 2100);
    const token = runId;
    window.setTimeout(() => {
      if (runId === token && state === 'playing' && !started) showHint(TIPS[(lv - 1) % TIPS.length], 5200);
    }, 280);
  }

  function goMenu() {
    runId++;
    hideOverlays(); hideBanner(); hideHint();
    activePointer = null; spaceHeld = false; grabHeld = false; autoHold = false;
    attached = false; attachedIdx = -1;
    dom.stage.classList.remove('is-grabbing');
    state = 'menu';
    level = null;
    setView('menu');
    setAccent('#7cf5c4');
    dom.screenMap.hidden = true;
    dom.screenMenu.hidden = false;
    updateMenu();
    updateSoundUI();
    blurActive();
  }

  function mapFocusChapter() {
    const next = nextUnsolved();
    let lv = next;
    if (!lv) lv = currentLevel >= 1 && currentLevel <= LEVEL_COUNT ? currentLevel : save.unlocked;
    return chapterIndex(clamp(lv, 1, LEVEL_COUNT));
  }

  function ensureMapChapters() {
    if (dom.mapChapter.options.length) return;
    let html = '';
    CHAPTERS.forEach((ch, i) => {
      html += '<option value="' + i + '">Chapter ' + pad2(ch.no) + ' · ' + ch.name + '</option>';
    });
    dom.mapChapter.innerHTML = html;
  }

  function renderMapChapter() {
    const ch = CHAPTERS[mapChapter] || CHAPTERS[0];
    const next = nextUnsolved();
    let done = 0;
    let cards = '';
    for (let lv = ch.from; lv <= ch.to; lv++) {
      const rec = save.levels[lv];
      if (rec) done++;
      const unlocked = lv <= save.unlocked || !!rec;
      const isCurrent = lv === next;
      const cls = 'level-card' + (rec ? ' is-solved' : '') + (isCurrent ? ' is-current' : '') + (!unlocked ? ' is-locked' : '');
      let stars = '';
      const count = rec ? rec.stars : 0;
      for (let s = 1; s <= 3; s++) stars += '<i' + (s <= count ? ' class="on"' : '') + '>★</i>';
      let foot = '';
      if (!unlocked) foot = '<svg class="icon"><use href="#i-lock"></use></svg><span>Locked</span>';
      else if (rec) foot = '<span>Best ' + fmt(rec.bestScore) + '</span>';
      else foot = '<span>' + (isCurrent ? 'Play now' : 'Open') + '</span>';
      const label = 'Grove ' + fmt(lv) + ', ' + LEVEL_NAMES[lv - 1] + (unlocked ? (rec ? ', cleared with ' + count + ' stars' : ', play now') : ', locked');
      cards += '<button type="button" class="' + cls + '" style="--ch:' + THEMES[ch.theme].accent + '" data-level="' + lv + '" aria-label="' + label + '"' + (unlocked ? '' : ' disabled') + '>' +
        '<span class="card-no">' + pad2(lv) + '</span>' +
        '<strong class="card-name">' + LEVEL_NAMES[lv - 1] + '</strong>' +
        '<span class="card-stars" aria-hidden="true">' + stars + '</span>' +
        '<span class="card-foot">' + foot + '</span>' +
        '</button>';
    }
    dom.chapters.innerHTML = '<section class="chapter" style="--ch:' + THEMES[ch.theme].accent + '">' +
      '<div class="chapter-head"><div><span class="chapter-no">Chapter ' + pad2(ch.no) + ' of ' + CHAPTER_COUNT + '</span><h3>' + ch.name + '</h3><p>' + ch.blurb + '</p></div>' +
      '<span class="chapter-count">' + done + ' / ' + (ch.to - ch.from + 1) + '</span></div>' +
      '<div class="level-row">' + cards + '</div></section>';
    dom.mapChapter.value = String(mapChapter);
    dom.btnMapPrev.disabled = mapChapter <= 0;
    dom.btnMapNext.disabled = mapChapter >= CHAPTERS.length - 1;
    dom.btnMapCurrent.disabled = mapChapter === mapFocusChapter();
  }

  function showMapChapter(idx) {
    mapChapter = clamp(idx, 0, CHAPTERS.length - 1);
    renderMapChapter();
    dom.screenMap.scrollTop = 0;
  }

  function buildMap() {
    ensureMapChapters();
    dom.mapSummary.textContent = fmt(solvedCount()) + ' of ' + fmt(LEVEL_COUNT) + ' groves aglow · ' + fmt(totalStars()) + ' of ' + fmt(LEVEL_COUNT * 3) + ' stars · best glow ' + fmt(totalBest());
    renderMapChapter();
  }

  function openMap() {
    if (state === 'playing' || state === 'paused') {
      attached = false; attachedIdx = -1; grabHeld = false; autoHold = false;
      activePointer = null; spaceHeld = false;
    }
    runId++;
    hideOverlays(); hideBanner(); hideHint();
    dom.stage.classList.remove('is-grabbing');
    state = 'map';
    level = null;
    setView('map');
    setAccent('#7cf5c4');
    dom.screenMenu.hidden = true;
    dom.screenMap.hidden = false;
    mapChapter = mapFocusChapter();
    buildMap();
    blurActive();
    dom.btnMapClose.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (state !== 'playing' || modal) return;
    const wasAttached = attached;
    const idx = attachedIdx;
    attached = false; attachedIdx = -1;
    if (wasAttached) { lastReleaseIdx = idx; releaseLock = 0.14; }
    activePointer = null; spaceHeld = false; grabHeld = false; autoHold = false;
    dom.stage.classList.remove('is-grabbing');
    state = 'paused';
    acc = 0;
    setView('paused');
    dom.pauseNote.textContent = 'Grove ' + pad2(currentLevel) + ' · ' + level.name + ' · ' + fmt(score) + ' glow';
    showOverlay('pause');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    hideOverlays();
    state = 'playing';
    setView('playing');
    acc = 0;
    iFrames = Math.max(iFrames, 0.4);
    blurActive();
  }

  function restartLevel() {
    if (currentLevel >= 1) startLevel(currentLevel);
  }

  function populateWin() {
    const r = winResult;
    if (!r) return;
    const chapterEnd = r.level % CHAPTER_SIZE === 0 && !r.final;
    dom.winEyebrow.textContent = r.final ? 'The final grove' : 'Grove ' + pad2(r.level) + ' complete';
    dom.winTitle.textContent = r.final ? 'The Heartwood blooms.' : chapterEnd ? 'A new chapter wakes.' : WIN_TITLES[r.level % WIN_TITLES.length];
    dom.winNote.textContent = r.name + ' · ' + fmtTime(r.time) + ' · par ' + r.par + 's';
    let starHtml = '';
    for (let i = 0; i < 3; i++) starHtml += '<span class="star' + (i < r.stars ? ' is-on' : '') + '">★</span>';
    dom.winStars.innerHTML = starHtml;
    dom.winBreakdown.innerHTML =
      '<div class="breakdown-row"><span>Fireflies · ' + r.flies + '/' + r.totalFlies + '</span><strong>+' + fmt(r.fireflyScore) + '</strong></div>' +
      '<div class="breakdown-row"><span>Hearts kept · ' + r.hearts + '/3</span><strong>+' + fmt(r.heartBonus) + '</strong></div>' +
      '<div class="breakdown-row"><span>Time bonus · ' + fmtTime(r.time) + '</span><strong>+' + fmt(r.timeBonus) + '</strong></div>' +
      '<div class="breakdown-row"><span>Grove cleared</span><strong>+' + fmt(r.clearBonus) + '</strong></div>' +
      '<div class="breakdown-row total"><span>Total glow</span><strong>' + fmt(r.total) + '</strong></div>';
    dom.winBadge.hidden = false;
    dom.winBadge.textContent = r.final ? '★ All ' + fmt(LEVEL_COUNT) + ' groves aglow' : r.isBest ? '✦ New best glow' : 'Best glow ' + fmt(r.prevBest);
    dom.btnNext.innerHTML = (r.final ? 'Back to the grove map' : 'Next grove') + ' <svg class="icon"><use href="#i-arrow"></use></svg>';
  }

  function populateLost() {
    dom.lostNote.textContent = 'Every lantern dims now and then. The vines will wait for you.';
    dom.lostStats.innerHTML = '<span><b>' + flies + '</b> / ' + level.totalFlies + ' fireflies</span><span><b>' + fmt(score) + '</b> glow</span>';
  }

  function winLevel() {
    if (state !== 'playing') return;
    grabHeld = false; autoHold = false; attached = false; attachedIdx = -1;
    activePointer = null; spaceHeld = false;
    dom.stage.classList.remove('is-grabbing');

    const clearBonus = 250;
    const heartBonus = hearts * 100;
    const timeBonus = Math.max(0, Math.round((level.par - playTime) * 8));
    const fireflyScore = score;
    const total = fireflyScore + clearBonus + heartBonus + timeBonus;
    let stars = 1;
    if (flies >= Math.ceil(level.totalFlies * 0.6)) stars++;
    if (flies === level.totalFlies && hearts === 3) stars++;

    const prev = save.levels[currentLevel] || null;
    const prevBest = prev ? prev.bestScore : 0;
    const isBest = !prev || total > prev.bestScore;
    save.levels[currentLevel] = {
      stars: Math.max(stars, prev ? prev.stars : 0),
      bestScore: Math.max(total, prevBest),
      bestTime: prev && prev.bestTime > 0 ? Math.min(prev.bestTime, playTime) : playTime,
      bestFlies: Math.max(flies, prev ? prev.bestFlies : 0),
    };
    save.unlocked = Math.max(save.unlocked, Math.min(LEVEL_COUNT, currentLevel + 1));
    persist();

    score = total;
    winResult = {
      level: currentLevel, name: level.name, stars, flies, totalFlies: level.totalFlies, hearts,
      time: playTime, par: level.par, fireflyScore, clearBonus, heartBonus, timeBonus, total,
      isBest, prevBest, final: currentLevel === LEVEL_COUNT,
    };
    state = 'won';
    acc = 0; iFrames = 0;
    setView('won');
    hideHint(); hideBanner();
    updateHud();
    bump(dom.hudScoreBox);
    Sound.win(stars, winResult.final);
    celebrate();
    updateMenu();
    const token = runId;
    window.setTimeout(() => {
      if (runId === token && state === 'won') { populateWin(); showOverlay('win'); }
    }, 820);
  }

  function failLevel() {
    if (state !== 'playing') return;
    state = 'lost';
    grabHeld = false; autoHold = false; attached = false; attachedIdx = -1;
    activePointer = null; spaceHeld = false;
    dom.stage.classList.remove('is-grabbing');
    acc = 0;
    hideHint();
    setView('lost');
    Sound.fail();
    const token = runId;
    window.setTimeout(() => {
      if (runId === token && state === 'lost') { populateLost(); showOverlay('lost'); }
    }, 480);
  }

  /* ============================================================
     Grabbing, swinging, catching, losing
     ============================================================ */

  function findAttach(ignoreLock) {
    if (!level) return -1;
    let best = -1;
    let bestScore = Infinity;
    // After letting go of the final vine on the way up, let the hero fly to the gate.
    const finalIdx = level.anchors.length - 1;
    if (lastReleaseIdx === finalIdx && player.x > level.anchors[finalIdx].x - 20 && player.vx > 40) return -1;
    for (let i = 0; i < level.anchors.length; i++) {
      if (!ignoreLock && releaseLock > 0 && i === lastReleaseIdx) continue;
      const a = level.anchors[i];
      const dx = a.x - player.x;
      const dy = a.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_ROPE + 8) continue;
      if (dy > 88) continue;
      let s = dist;
      if (dx < 0) s += 165 + Math.min(150, -dx * 1.4);
      if (dist < MIN_ROPE) s += (MIN_ROPE - dist) * 0.5;
      if (s < bestScore) { bestScore = s; best = i; }
    }
    return best;
  }

  function attachTo(i) {
    const a = level.anchors[i];
    const dx = player.x - a.x;
    const dy = player.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    attached = true;
    attachedIdx = i;
    ropeLen = clamp(dist, MIN_ROPE, MAX_ROPE);
    checkpointIdx = i;
    autoHold = false;
    anchorPulse[i] = 1;
    addRingFx(a.x, a.y, level.theme.accent, 16, 0.5);
    for (let k = 0; k < 5; k++) addSparkFx(a.x, a.y, 1, level.theme.accent, { speed: [40, 150], size: [1.6, 3.6], life: [0.3, 0.6] });
    Sound.grab();
  }

  function attemptAttach() {
    const idx = findAttach(false);
    if (idx < 0) return false;
    attachTo(idx);
    return true;
  }

  function releaseRope(withFx) {
    if (!attached) return;
    const idx = attachedIdx;
    attached = false;
    attachedIdx = -1;
    lastReleaseIdx = idx;
    releaseLock = 0.22;
    if (withFx && state === 'playing') {
      player.vx += 16;
      player.vy -= 14;
      Sound.release();
      addRingFx(player.x, player.y, level.theme.accent, 14, 0.32);
      for (let k = 0; k < 4; k++) addSparkFx(player.x, player.y, 1, level.theme.accent, { speed: [25, 95], size: [1.4, 3], life: [0.25, 0.45] });
    }
  }

  function beginGrabInput() {
    if (state !== 'playing' || modal) return;
    autoHold = false;
    grabHeld = true;
    if (!started) {
      started = true;
      player.vx = 178;
      player.vy = -118;
      checkpointIdx = -1;
      hideHint();
    }
    if (!attached) attemptAttach();
    dom.stage.classList.add('is-grabbing');
  }

  function endGrabInput() {
    dom.stage.classList.remove('is-grabbing');
    if (state !== 'playing') return;
    autoHold = false;
    grabHeld = false;
    if (attached) releaseRope(true);
  }

  function respawnAtCheckpoint() {
    trail = [];
    trailTimer = 0;
    releaseLock = 0;
    lastReleaseIdx = -1;
    if (checkpointIdx >= 0 && level.anchors[checkpointIdx]) {
      const a = level.anchors[checkpointIdx];
      player.x = a.x - 56;
      player.y = a.y + 132;
      player.vx = 168;
      player.vy = 0;
      attached = true;
      attachedIdx = checkpointIdx;
      ropeLen = Math.hypot(player.x - a.x, player.y - a.y);
      grabHeld = true;
      autoHold = false;
      anchorPulse[checkpointIdx] = 1;
      addRingFx(a.x, a.y, level.theme.accent, 20, 0.5);
    } else {
      player.x = level.start.x;
      player.y = level.start.y;
      player.vx = 0;
      player.vy = 0;
      player.rot = 0;
      attached = false;
      attachedIdx = -1;
      ropeLen = 0;
      started = false;
      grabHeld = false;
      autoHold = false;
    }
  }

  function hurtPlayer(h) {
    if (debugGod) { iFrames = 0.45; return; }
    hearts = Math.max(0, hearts - 1);
    iFrames = 1.8;
    chain = 0;
    multiplier = 1;
    const ang = Math.atan2(player.y - h.cy, player.x - h.cx) || 0;
    player.vx += Math.cos(ang) * 220;
    player.vy += Math.sin(ang) * 170 - 70;
    shake = 15;
    hurtFlash = 1;
    bump(dom.hudHearts);
    updateHud();
    Sound.hurt();
    textFx(player.x, player.y - 36, 'Ouch!', '#ff9bb0', 20, 0.8);
    addRingFx(h.cx, h.cy, '#ff8a9f', 22, 0.4);
    for (let k = 0; k < 12; k++) addSparkFx(h.cx, h.cy, 1, '#ff8a9f', { speed: [70, 240], size: [2, 4.6], life: [0.35, 0.7], gravity: 260 });
    if (hearts <= 0) failLevel();
  }

  function handleFall() {
    if (debugGod) { respawnAtCheckpoint(); return; }
    hearts = Math.max(0, hearts - 1);
    iFrames = 1.8;
    chain = 0;
    multiplier = 1;
    shake = 14;
    hurtFlash = 0.8;
    bump(dom.hudHearts);
    updateHud();
    Sound.fall();
    if (hearts <= 0) { failLevel(); return; }
    showBanner('The vine caught you · ' + hearts + ' heart' + (hearts === 1 ? '' : 's') + ' left', 2200);
    respawnAtCheckpoint();
  }

  function collectFirefly(f) {
    f.got = true;
    flies++;
    chain++;
    const newMult = Math.min(5, 1 + Math.floor(chain / 4));
    const leveled = newMult > multiplier;
    multiplier = newMult;
    const pts = 25 * multiplier;
    score += pts;
    Sound.collect(chain - 1, multiplier);
    bump(dom.hudScoreBox);
    updateHud();
    const fy = f.y + Math.sin(playTime * 2.1 + f.phase) * 6;
    textFx(f.x, fy - 24, '+' + pts, leveled ? level.theme.accent2 : '#ffe08a', 20 + Math.min(8, multiplier * 2), 0.9);
    if (leveled) textFx(f.x, fy - 52, '×' + multiplier + ' glow!', level.theme.accent, 17, 1.15);
    addRingFx(f.x, fy, '#ffe08a', 14, 0.42);
    for (let k = 0; k < 9; k++) {
      addSparkFx(f.x, fy, 1, k % 2 ? '#ffe08a' : level.theme.accent2, { speed: [40, 190], size: [2, 4.4], life: [0.35, 0.7], gravity: 90 });
    }
  }

  function updateHazards() {
    if (!level) return;
    const t = playTime;
    for (const h of level.hazards) {
      const off = Math.sin(t * h.speed + h.phase) * h.amp;
      h.cx = h.x + (h.axis === 'x' ? off : 0);
      h.cy = h.y + (h.axis === 'y' ? off : 0);
    }
  }

  function physicsStep(dt) {
    if (state !== 'playing') return;
    if (!started) { player.rot += (0 - player.rot) * Math.min(1, dt * 8); return; }
    playTime += dt;
    releaseLock = Math.max(0, releaseLock - dt);
    iFrames = Math.max(0, iFrames - dt);
    for (let i = 0; i < anchorPulse.length; i++) if (anchorPulse[i] > 0) anchorPulse[i] = Math.max(0, anchorPulse[i] - dt * 2.4);

    if (grabHeld && !attached && releaseLock <= 0) attemptAttach();
    if (attached && !grabHeld) releaseRope(true);

    if (attached) {
      const a = level.anchors[attachedIdx];
      const reeling = !autoHold;
      if (reeling) ropeLen = Math.max(MIN_ROPE, ropeLen - REEL * dt);
      player.vy += GRAV * dt;
      let dx = player.x - a.x, dy = player.y - a.y;
      let d = Math.hypot(dx, dy) || 1;
      let nx = dx / d, ny = dy / d;
      if (reeling) {
        const tx = ny, ty = -nx;
        const vt = player.vx * tx + player.vy * ty;
        if (vt > -110) { player.vx += tx * PUMP * dt; player.vy += ty * PUMP * dt; }
      }
      const drag = Math.exp(-0.08 * dt);
      player.vx *= drag; player.vy *= drag;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      dx = player.x - a.x; dy = player.y - a.y;
      d = Math.hypot(dx, dy) || 1;
      if (d > ropeLen) {
        nx = dx / d; ny = dy / d;
        player.x = a.x + nx * ropeLen;
        player.y = a.y + ny * ropeLen;
        const vr = player.vx * nx + player.vy * ny;
        if (vr > 0) { player.vx -= nx * vr * 0.995; player.vy -= ny * vr * 0.995; }
      }
      const target = clamp(player.vx / 900, -0.55, 0.55) + clamp(((player.y - a.y) / Math.max(70, ropeLen)) * 0.25, -0.2, 0.2);
      player.rot += (target - player.rot) * Math.min(1, dt * 9);
    } else {
      player.vy += GRAV * dt;
      player.vx *= Math.exp(-0.02 * dt);
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      const target = clamp(player.vy / 1100, -0.5, 0.5) * 0.7 + clamp(player.vx / 1600, -0.3, 0.3);
      player.rot += (target - player.rot) * Math.min(1, dt * 7);
    }

    const sp = Math.hypot(player.vx, player.vy);
    if (sp > MAX_SPEED) { player.vx *= MAX_SPEED / sp; player.vy *= MAX_SPEED / sp; }

    trailTimer -= dt;
    if (trailTimer <= 0) {
      trailTimer = 0.02;
      if (sp > 70) {
        trail.unshift({ x: player.x, y: player.y });
        if (trail.length > 15) trail.pop();
      }
    }

    updateHazards();

    for (const f of level.fireflies) {
      if (f.got) continue;
      const fy = f.y + Math.sin(playTime * 2.1 + f.phase) * 6;
      const dx = f.x - player.x, dy = fy - player.y;
      if (dx * dx + dy * dy < 46 * 46) collectFirefly(f);
    }

    if (hearts > 0) {
      for (const h of level.hazards) {
        const dx = player.x - h.cx, dy = player.y - h.cy;
        const rr = player.r + h.r - 2;
        if (dx * dx + dy * dy < rr * rr) {
          if (iFrames <= 0) hurtPlayer(h);
          if (state !== 'playing') return;
          break;
        }
      }
    }

    if (player.y - player.r > DEATH_Y) {
      handleFall();
      if (state !== 'playing') return;
      if (attached) { iFrames = Math.max(iFrames, 1.6); grabHeld = true; autoHold = false; }
    }

    if (player.x >= level.gate.x - 16) { winLevel(); return; }
  }

  /* ============================================================
     Particles and floating text
     ============================================================ */

  function addFx(p) {
    if (fx.length > 340) fx.splice(0, fx.length - 310);
    fx.push(p);
  }

  function addSparkFx(x, y, n, color, opts) {
    opts = opts || {};
    const sp0 = opts.speed ? opts.speed[0] : 40, sp1 = opts.speed ? opts.speed[1] : 180;
    const li0 = opts.life ? opts.life[0] : 0.35, li1 = opts.life ? opts.life[1] : 0.8;
    const sz0 = opts.size ? opts.size[0] : 2, sz1 = opts.size ? opts.size[1] : 4.5;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const sp = lerp(sp0, sp1, Math.random());
      const life = lerp(li0, li1, Math.random());
      addFx({
        shape: opts.shape || (Math.random() < 0.35 ? 'spark' : 'dot'),
        x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (opts.up || 0),
        life, max: life, size: lerp(sz0, sz1, Math.random()), color,
        gravity: opts.gravity !== undefined ? opts.gravity : 0,
        drag: opts.drag !== undefined ? opts.drag : 1.6,
        rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8,
      });
    }
  }

  function addRingFx(x, y, color, size, life) {
    life = life || 0.45;
    addFx({ shape: 'ring', x, y, vx: 0, vy: 0, life, max: life, size: size || 18, color, gravity: 0, drag: 0, rot: 0, vr: 0 });
  }

  function textFx(x, y, text, color, size, life) {
    life = life || 0.95;
    addFx({ shape: 'text', x, y, vx: 0, vy: -54, life, max: life, size: size || 22, color, gravity: 0, drag: 1.5, rot: 0, vr: 0, text });
  }

  function celebrate() {
    const th = level.theme;
    const g = level.gate;
    addRingFx(g.x, g.y, th.accent, 52, 0.9);
    addRingFx(g.x, g.y, '#ffe08a', 30, 0.75);
    const palette = [th.accent, th.accent2, '#ffe08a', '#ffffff', '#ff9bb0'];
    for (let i = 0; i < 58; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.7;
      const sp = 110 + Math.random() * 430;
      const life = 1.1 + Math.random() * 1.2;
      const leaf = i % 3 === 0;
      addFx({
        shape: leaf ? 'leaf' : (i % 3 === 1 ? 'spark' : 'dot'),
        x: g.x + (Math.random() - 0.5) * 80, y: g.y + (Math.random() - 0.5) * 70,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 80,
        life, max: life, size: leaf ? 8 + Math.random() * 8 : 2.5 + Math.random() * 4.5,
        color: palette[i % palette.length], gravity: leaf ? 150 : 230, drag: 1.1,
        rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10,
      });
    }
    addSparkFx(player.x, player.y, 20, th.accent, { speed: [80, 300], size: [2, 6], life: [0.6, 1.3], gravity: 200 });
  }

  function updateFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.life -= dt;
      if (p.life <= 0) { fx.splice(i, 1); continue; }
      const d = Math.exp(-(p.drag || 0) * dt);
      p.vx *= d; p.vy *= d;
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += (p.vr || 0) * dt;
    }
  }

  function drawFx() {
    for (const p of fx) {
      const k = clamp(p.life / p.max, 0, 1);
      const fade = p.shape === 'text' ? Math.min(1, k * 2.2) : k;
      if (p.shape === 'ring') {
        ctx.strokeStyle = rgba(p.color, fade * 0.85);
        ctx.lineWidth = 3.2 * fade + 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - k) * 1.9), 0, TAU);
        ctx.stroke();
      } else if (p.shape === 'text') {
        ctx.font = '800 ' + p.size + 'px ' + UI_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(4,16,22,' + (0.82 * fade) + ')';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = rgba(p.color, fade);
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.shape === 'leaf') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = rgba(p.color, fade);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (p.shape === 'spark') {
        const r = p.size * (0.45 + 0.55 * k) * 1.8;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = rgba(p.color, fade);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = i * Math.PI / 4;
          const rr = i % 2 === 0 ? r : r * 0.34;
          const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = rgba(p.color, fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * k), 0, TAU);
        ctx.fill();
      }
    }
  }

  /* ============================================================
     Painted backdrop (sky, moon, hills, trees)
     ============================================================ */

  const STARS = (function () {
    const r = mulberry32(1337);
    const out = [];
    for (let i = 0; i < 108; i++) {
      const big = i % 11 === 0;
      out.push({ x: r(), y: r() * 0.68, r: big ? 1.9 : 0.55 + r() * 1.2, a: 0.25 + r() * 0.55, ph: r() * TAU, sp: 0.4 + r() * 1.6, big });
    }
    return out;
  })();

  function hillY(sx, cx, factor, baseY, amp, wave, phase) {
    const xx = sx / SC + cx * factor;
    return baseY + Math.sin(xx / wave + phase) * amp + Math.sin(xx / (wave * 0.43) + phase * 1.7) * amp * 0.35;
  }

  function drawHill(color, cx, cy, factor, baseFrac, amp, wave, phase) {
    const baseY = H * baseFrac - (cy - 180) * 0.06 * SC;
    const a = amp * clamp(H / 700, 0.8, 1.25);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-30, H + 20);
    for (let x = -30; x <= W + 30; x += 22) ctx.lineTo(x, hillY(x, cx, factor, baseY, a, wave, phase));
    ctx.lineTo(W + 30, H + 20);
    ctx.closePath();
    ctx.fill();
  }

  function drawMoon(th, cx, cy, time) {
    const mR = clamp(Math.min(W, H) * 0.105, 36, 104);
    const mx = W * 0.85 - (cx - 500) * 0.012 * SC;
    const my = H * 0.17 - (cy - 200) * 0.03 * SC;
    const halo = ctx.createRadialGradient(mx, my, mR * 0.4, mx, my, mR * 3.5);
    halo.addColorStop(0, th.moonHalo);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, mR * 3.5, 0, TAU); ctx.fill();

    ctx.strokeStyle = rgba(th.moonGlow, 0.15);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mx, my, mR * 1.55 + Math.sin(time * 0.7) * 2, 0, TAU); ctx.stroke();

    const disc = ctx.createRadialGradient(mx - mR * 0.32, my - mR * 0.34, mR * 0.1, mx, my, mR);
    disc.addColorStop(0, '#fffdf3');
    disc.addColorStop(0.55, th.moon);
    disc.addColorStop(1, th.moonGlow);
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(mx, my, mR, 0, TAU); ctx.fill();

    ctx.fillStyle = 'rgba(50,45,85,0.09)';
    const craters = [[-0.32, -0.18, 0.17], [0.24, -0.32, 0.11], [0.2, 0.24, 0.2], [-0.24, 0.3, 0.1], [0.48, 0.04, 0.08], [-0.02, 0.02, 0.07]];
    for (const c of craters) {
      ctx.beginPath();
      ctx.arc(mx + c[0] * mR, my + c[1] * mR, c[2] * mR, 0, TAU);
      ctx.fill();
    }
  }

  function drawBackdrop(th, cx, cy, time) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, th.sky[0]);
    sky.addColorStop(0.55, th.sky[1]);
    sky.addColorStop(1, th.sky[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (const s of STARS) {
      let sx = (s.x * W - cx * 0.025 * SC) % (W + 60);
      if (sx < 0) sx += W + 60;
      sx -= 30;
      const sy = s.y * H * 0.7 - (cy - 200) * 0.035 * SC;
      if (sy < -8 || sy > H * 0.78) continue;
      const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * s.sp + s.ph));
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = th.star;
      ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, TAU); ctx.fill();
      if (s.big) {
        ctx.globalAlpha = s.a * tw * 0.55;
        ctx.fillRect(sx - s.r * 4.2, sy - 0.6, s.r * 8.4, 1.2);
        ctx.fillRect(sx - 0.6, sy - s.r * 4.2, 1.2, s.r * 8.4);
      }
    }
    ctx.globalAlpha = 1;

    // Soft color glows
    const span = Math.max(W, H) * 0.55;
    const g1 = ctx.createRadialGradient(W * 0.2, H * 0.44, 0, W * 0.2, H * 0.44, span);
    g1.addColorStop(0, rgba(th.accent, 0.11)); g1.addColorStop(1, rgba(th.accent, 0));
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(W * 0.82, H * 0.24, 0, W * 0.82, H * 0.24, span);
    g2.addColorStop(0, rgba(th.moonGlow, 0.11)); g2.addColorStop(1, rgba(th.moonGlow, 0));
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

    drawMoon(th, cx, cy, time);

    // Rolling hills, far to near
    const a1 = 26 * clamp(H / 700, 0.8, 1.25);
    drawHill(th.hillFar, cx, cy, 0.09, 0.68, a1, 330, 0.6);
    drawHill(th.hillMid, cx, cy, 0.16, 0.77, a1 * 1.2, 260, 2.1);
    drawHill(th.hillNear, cx, cy, 0.26, 0.88, a1, 210, 4.0);
  }

  function drawLeafShape(x, y, len, wid, ang, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.3, -wid, len * 0.82, -wid * 0.72, len, 0);
    ctx.bezierCurveTo(len * 0.82, wid * 0.72, len * 0.3, wid, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTrees(th, cx, cy, time) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const par = 0.5, spacing = 360;
    const k0 = Math.floor((cx * par - 260) / spacing) - 1;
    const count = Math.ceil(viewW / spacing) + 4;
    for (let k = k0; k < k0 + count; k++) {
      const h1 = hash01(k * 13.37 + 2.1);
      const h2 = hash01(k * 7.13 + 5.7);
      const wx = k * spacing + h1 * 160;
      const sx = (wx - cx * par) * SC;
      if (sx < -170 || sx > W + 170) continue;
      const bw = (32 + h2 * 42) * SC;
      const sway = Math.sin(time * 0.22 + k * 1.7) * 6 * SC;
      const topX = sx + sway + (h2 - 0.5) * 46 * SC;

      ctx.fillStyle = th.tree;
      ctx.beginPath();
      ctx.moveTo(sx - bw * 0.82, H + 40);
      ctx.bezierCurveTo(sx - bw * 0.6, H * 0.62, topX - bw * 0.34, H * 0.32, topX - bw * 0.32, -60);
      ctx.lineTo(topX + bw * 0.32, -60);
      ctx.bezierCurveTo(topX + bw * 0.34, H * 0.32, sx + bw * 0.6, H * 0.62, sx + bw * 0.82, H + 40);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = th.treeRim;
      ctx.lineWidth = Math.max(1.2, 2 * SC);
      ctx.beginPath();
      ctx.moveTo(sx - bw * 0.78, H + 30);
      ctx.bezierCurveTo(sx - bw * 0.56, H * 0.62, topX - bw * 0.32, H * 0.32, topX - bw * 0.3, -40);
      ctx.stroke();

      // Canopy that hangs from the top of the screen
      ctx.fillStyle = th.canopy;
      ctx.beginPath();
      ctx.ellipse(topX - bw * 0.7, 16 * SC, bw * 0.95, 28 * SC, -0.3, 0, TAU);
      ctx.ellipse(topX + bw * 0.55, 4 * SC, bw * 0.9, 24 * SC, 0.25, 0, TAU);
      ctx.ellipse(topX - bw * 0.05, -12 * SC, bw * 0.75, 26 * SC, 0, 0, TAU);
      ctx.fill();

      // Hanging vine
      const vx = topX + bw * 0.25 + Math.sin(time * 0.6 + k) * 8 * SC;
      ctx.strokeStyle = 'rgba(6,32,34,0.82)';
      ctx.lineWidth = Math.max(2, 4 * SC);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(topX + bw * 0.24, 10 * SC);
      ctx.bezierCurveTo(topX + bw * 0.7, H * 0.2, vx - bw * 0.5, H * 0.3, vx, H * 0.43);
      ctx.stroke();
      drawLeafShape(vx, H * 0.43, 18 * SC, 7 * SC, Math.PI * 0.5 + 0.3, 'rgba(10,44,42,0.9)');

      // Glowing knot on some trunks
      if (h1 > 0.35) {
        const gx = sx + (h1 - 0.5) * bw * 0.4;
        const gy = H * (0.34 + h2 * 0.26);
        const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 24 * SC);
        gg.addColorStop(0, rgba(th.accent, 0.22));
        gg.addColorStop(1, rgba(th.accent, 0));
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(gx, gy, 24 * SC, 0, TAU); ctx.fill();
        ctx.fillStyle = rgba(th.accent, 0.4);
        ctx.beginPath(); ctx.arc(gx, gy, 2.4 * SC, 0, TAU); ctx.fill();
      }
    }
  }

  function drawGlowDot(x, y, r, hex, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(hex, alpha));
    g.addColorStop(1, rgba(hex, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(hex, Math.min(1, alpha * 2.6));
    ctx.beginPath(); ctx.arc(x, y, Math.max(1, r * 0.16), 0, TAU); ctx.fill();
  }

  function drawRopeLine(ax, ay, hx, hy, th) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(th.accent, 0.24);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = '#a9ffe0';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ax - 1, ay - 1); ctx.lineTo(hx - 1, hy - 1); ctx.stroke();
    const steps = Math.max(2, Math.floor(Math.hypot(hx - ax, hy - ay) / 46));
    for (let i = 1; i < steps; i++) {
      const k = i / steps;
      ctx.fillStyle = rgba(th.accent, 0.55);
      ctx.beginPath(); ctx.arc(lerp(ax, hx, k), lerp(ay, hy, k), 2, 0, TAU); ctx.fill();
    }
  }

  function drawScreenMist(th, time) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const top = H * 0.68;
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, rgba(th.mist, 0));
    g.addColorStop(1, rgba(th.mist, 0.94));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W + 30; x += 30) {
      const y = top + 26 + Math.sin(x * 0.012 + time * 0.5) * 8 + Math.sin(x * 0.027 - time * 0.3) * 4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba(th.accent, 0.045);
    for (let k = 0; k < 4; k++) {
      const x = W * (0.2 + 0.2 * k) + Math.sin(time * 0.1 + k) * 40;
      ctx.beginPath();
      ctx.ellipse(x, H * 0.82 + k * 14, W * 0.22, H * 0.025, 0, 0, TAU);
      ctx.fill();
    }
  }

  function leafCluster(x, y, dir, vdir, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * s, vdir * s);
    ctx.rotate(Math.sin(t * 0.6) * 0.025);
    drawLeafShape(-6, -6, 156, 34, 0.1, 'rgba(3,15,21,0.9)');
    drawLeafShape(-2, 6, 112, 27, 0.46, 'rgba(4,22,26,0.82)');
    drawLeafShape(10, -4, 194, 40, 0.8, 'rgba(3,15,21,0.86)');
    drawLeafShape(44, 16, 98, 23, 1.12, 'rgba(5,26,28,0.74)');
    drawLeafShape(8, 30, 72, 18, 1.42, 'rgba(6,30,30,0.6)');
    ctx.restore();
  }

  function drawForeground(time) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const s = clamp(Math.min(W, H) / 700, 0.6, 1.15);
    leafCluster(-6, -6, 1, 1, s, time);
    leafCluster(W + 6, -6, -1, 1, s, time);
    leafCluster(-6, H + 6, 1, -1, s * 0.68, time);
    leafCluster(W + 6, H + 6, -1, -1, s * 0.68, time);
  }

  function drawScenic(time) {
    const th = THEMES[0];
    const scx = 520 + Math.sin(time * 0.045) * 80;
    const scy = 150;
    drawBackdrop(th, scx, scy, time);
    drawTrees(th, scx, scy, time);

    const ax = scx + viewW * (W >= 900 ? 0.73 : 0.69);
    const ay = scy + viewH * 0.23;
    const len = clamp(viewH * 0.245, 150, 215);
    const ang = 0.36 + Math.sin(time * 0.9) * 0.34;
    const hx = ax + Math.sin(ang) * len;
    const hy = ay + Math.cos(ang) * len;

    ctx.setTransform(DPR * SC, 0, 0, DPR * SC, -scx * SC * DPR, -scy * SC * DPR);

    // Tiny drifting lights
    for (let i = 0; i < 12; i++) {
      const fx0 = scx + (((i * 0.173 + time * 0.006) % 1) + 1) % 1 * viewW;
      const fy0 = scy + (0.3 + 0.42 * hash01(i * 3.1 + 1)) * viewH + Math.sin(time * 0.8 + i * 1.7) * 14;
      drawGlowDot(fx0, fy0, 9 + (i % 3) * 3, i % 4 === 0 ? '#ffe08a' : th.accent, 0.22 + 0.12 * Math.sin(time * 1.3 + i));
    }

    // Vine and glowing bud
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax + 18, scy - 80);
    ctx.bezierCurveTo(ax - 36, ay - 170, ax + 26, ay - 90, ax, ay - 16);
    ctx.strokeStyle = 'rgba(14,58,55,0.95)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = 'rgba(124,245,196,0.25)'; ctx.lineWidth = 1.6; ctx.stroke();
    drawLeafShape(ax - 18, ay - 92, 26, 9, -2.4, 'rgba(24,92,76,0.8)');
    drawLeafShape(ax + 4, ay - 62, 24, 8, -0.7, 'rgba(24,92,76,0.7)');
    drawAnchorAt(ax, ay, th, time, { hover: true, active: false, pulse: 0, spinIdx: 0 });
    drawRopeLine(ax, ay, hx, hy, th);
    drawHeroAt(hx, hy, ang * 0.42, time, ((time + 0.6) % 3.4) < 0.13, { invuln: false });

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawScreenMist(th, time);
    drawForeground(time);
  }

  /* ============================================================
     World drawing: vines, platforms, gate, characters
     ============================================================ */

  function drawStems(th, time) {
    for (let i = 0; i < level.anchors.length; i++) {
      const a = level.anchors[i];
      const bend = Math.sin(i * 1.7 + time * 0.35) * 14 + (i % 2 ? 8 : -8);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x + bend, camY - 90);
      ctx.bezierCurveTo(a.x - 28 + bend * 0.3, camY + viewH * 0.22, a.x + 24, a.y - 110, a.x, a.y - 16);
      ctx.strokeStyle = 'rgba(13,56,53,0.94)';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = rgba(th.accent, 0.2);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      for (let k = 1; k <= 2; k++) {
        const ly = a.y - 56 - k * 46;
        const lx = a.x + (k % 2 ? 17 : -14);
        drawLeafShape(lx, ly, 22, 8, k % 2 ? -0.45 : 2.65, 'rgba(24,92,76,0.72)');
      }
    }
  }

  function drawMushroom(x, y, s, th, time, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 1.1 + seed) * 0.08);
    drawGlowDot(0, -9 * s, 30 * s, th.accent2, 0.24);
    ctx.fillStyle = 'rgba(214,238,222,0.72)';
    ctx.beginPath();
    ctx.moveTo(-2.6 * s, 2 * s);
    ctx.quadraticCurveTo(-4 * s, -8 * s, -2.8 * s, -11 * s);
    ctx.lineTo(2.8 * s, -11 * s);
    ctx.quadraticCurveTo(4 * s, -8 * s, 2.6 * s, 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = th.accent2;
    ctx.beginPath();
    ctx.ellipse(0, -12 * s, 12 * s, 7.5 * s, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.beginPath();
    ctx.arc(-4 * s, -14 * s, 1.4 * s, 0, TAU);
    ctx.arc(3.5 * s, -13 * s, 1.1 * s, 0, TAU);
    ctx.arc(0, -17 * s, 0.9 * s, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPlatform(x1, x2, topY, th, time, seed) {
    const grad = ctx.createLinearGradient(0, topY, 0, 950);
    grad.addColorStop(0, th.platformTop);
    grad.addColorStop(0.22, th.platformSide);
    grad.addColorStop(1, '#04131a');
    const mid = (x1 + x2) / 2;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x1 - 10, 960);
    ctx.quadraticCurveTo(x1 - 26, topY + 70, x1 + 20, topY + 24);
    ctx.quadraticCurveTo(mid, topY - 16, x2 - 20, topY + 24);
    ctx.quadraticCurveTo(x2 + 26, topY + 70, x2 + 10, 960);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(th.accent, 0.52);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 + 24, topY + 23);
    ctx.quadraticCurveTo(mid, topY - 14, x2 - 24, topY + 23);
    ctx.stroke();

    ctx.strokeStyle = rgba(th.accent, 0.55);
    ctx.lineWidth = 2;
    const half = (x2 - x1) / 2;
    for (let i = 0; i < 12; i++) {
      const gx = lerp(x1 + 34, x2 - 34, hash01(seed + i * 2.7));
      const u = clamp((gx - mid) / half, -1, 1);
      const gy = lerp(topY + 24, topY - 8, 1 - u * u) + 3;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx - 3, gy - 9, gx - 6, gy - 11);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 1, gy - 11, gx + 2, gy - 15);
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 8, gx + 7, gy - 9);
      ctx.stroke();
    }

    drawMushroom(x1 + 24, topY + 26, 0.95, th, time, seed + 1);
    drawMushroom(x2 - 26, topY + 27, 0.8, th, time, seed + 4);
  }

  function drawGate(th, time) {
    const g = level.gate;
    const padY = 592;
    const boost = state === 'won' ? 1.35 : 1;

    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(g.x + s * 92, padY + 10);
      ctx.quadraticCurveTo(g.x + s * 102, g.y + 90, g.x + s * 82, g.y - 6);
      ctx.strokeStyle = rgba(th.accent, 0.46);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const lx = g.x + s * 98, ly = g.y + 76;
      drawGlowDot(lx, ly, 28, th.accent2, 0.4 * boost);
      ctx.fillStyle = '#ffefbf';
      ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, TAU); ctx.fill();
    }

    const halo = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, 190);
    halo.addColorStop(0, rgba(th.accent, 0.3 * boost));
    halo.addColorStop(0.55, rgba(th.accent, 0.08 * boost));
    halo.addColorStop(1, rgba(th.accent, 0));
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(g.x, g.y, 190, 0, TAU); ctx.fill();

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(time * 0.08);
    for (let k = 0; k < 6; k++) {
      ctx.rotate(TAU / 6);
      ctx.beginPath();
      ctx.ellipse(0, -54, 21, 37, 0, 0, TAU);
      ctx.fillStyle = rgba(th.accent, 0.09);
      ctx.fill();
      ctx.strokeStyle = rgba(th.accent, 0.5);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = rgba(th.accent2, 0.62);
      ctx.beginPath(); ctx.arc(0, -86, 3, 0, TAU); ctx.fill();
    }
    ctx.restore();

    ctx.beginPath(); ctx.arc(g.x, g.y, 64, 0, TAU);
    ctx.strokeStyle = rgba(th.accent, 0.26); ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 3.2; ctx.stroke();

    const portal = ctx.createRadialGradient(g.x - 10, g.y - 12, 2, g.x, g.y, 44);
    portal.addColorStop(0, 'rgba(255,255,255,0.6)');
    portal.addColorStop(0.45, rgba(th.accent2, 0.4 * boost));
    portal.addColorStop(0.85, rgba(th.accent, 0.24 * boost));
    portal.addColorStop(1, rgba(th.accent, 0.04));
    ctx.fillStyle = portal;
    ctx.beginPath(); ctx.arc(g.x, g.y, 44, 0, TAU); ctx.fill();

    for (let k = 0; k < 3; k++) {
      const a0 = time * 0.6 + k * TAU / 3;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 30 - k * 7, a0, a0 + 1.7);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.32 - k * 0.06) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (let k = 0; k < 5; k++) {
      const a = time * 0.5 + k * TAU / 5;
      ctx.fillStyle = 'rgba(255,244,205,0.85)';
      ctx.beginPath(); ctx.arc(g.x + Math.cos(a) * 64, g.y + Math.sin(a) * 64, 2.4, 0, TAU); ctx.fill();
    }

    ctx.font = '700 12px ' + UI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba('#f2fff8', 0.7);
    ctx.fillText('M O O N   G A T E', g.x, g.y - 108 - Math.sin(time * 1.5) * 3);
  }

  function drawWorldMist(th, time) {
    const top = 660;
    const x0 = camX - 70;
    const x1 = camX + viewW + 100;
    const grad = ctx.createLinearGradient(0, top, 0, 945);
    grad.addColorStop(0, rgba(th.mist, 0));
    grad.addColorStop(0.25, rgba(th.mist, 0.55));
    grad.addColorStop(0.55, rgba(th.mist, 0.95));
    grad.addColorStop(1, th.mist);
    ctx.fillStyle = grad;
    ctx.beginPath();
    let first = true;
    for (let x = x0; x <= x1; x += 36) {
      const y = top + Math.sin(x * 0.009 + time * 0.5) * 11 + Math.sin(x * 0.023 - time * 0.33) * 5;
      if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
    }
    ctx.lineTo(x1, 955);
    ctx.lineTo(x0, 955);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgba(th.accent, 0.055);
    for (let k = 0; k < 6; k++) {
      const fx0 = camX + (((k * 0.23 + time * 0.012) % 1) + 1) % 1 * viewW;
      ctx.beginPath();
      ctx.ellipse(fx0, top + 26 + k * 12 + Math.sin(time * 0.5 + k) * 6, 120, 10, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawSpores(th, time) {
    for (let i = 0; i < 16; i++) {
      const fx0 = camX + (((i * 0.317 + time * 0.012) % 1) + 1) % 1 * viewW;
      const fy0 = camY + (0.22 + 0.62 * hash01(i * 5.3 + 2)) * viewH + Math.sin(time * 0.7 + i) * 16;
      drawGlowDot(fx0, fy0, 7 + (i % 3) * 3, i % 4 === 0 ? '#ffe08a' : th.accent, 0.2 + 0.1 * Math.sin(time * 1.2 + i));
    }
  }

  function drawAnchorAt(x, y, th, time, opts) {
    const hover = opts.hover, active = opts.active, pulse = opts.pulse || 0;
    drawGlowDot(x, y, active ? 74 : hover ? 62 : 46, th.accent, active ? 0.4 : hover ? 0.28 : 0.18);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.12 + (opts.spinIdx || 0) * 0.8);
    for (let k = 0; k < 5; k++) {
      ctx.rotate(TAU / 5);
      ctx.beginPath();
      ctx.ellipse(0, -15, 8, 16, 0, 0, TAU);
      ctx.fillStyle = rgba(th.accent, active ? 0.78 : hover ? 0.68 : 0.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    const cg = ctx.createRadialGradient(x - 4, y - 5, 1, x, y, 15);
    cg.addColorStop(0, '#fffbe8');
    cg.addColorStop(0.45, th.accent);
    cg.addColorStop(1, rgba(th.accent, 0.72));
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(x, y, 12.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.beginPath(); ctx.arc(x - 4, y - 5, 2.8, 0, TAU); ctx.fill();

    if (hover) {
      const r = 35 + Math.sin(time * 4.5) * 3;
      ctx.strokeStyle = rgba(th.accent, 0.62);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (pulse > 0) {
      ctx.strokeStyle = rgba(th.accent2, pulse * 0.85);
      ctx.lineWidth = 3 * pulse + 0.5;
      ctx.beginPath(); ctx.arc(x, y, 22 + (1 - pulse) * 48, 0, TAU); ctx.stroke();
    }
  }

  function drawFireflyAt(x, y, th, time, phase) {
    drawGlowDot(x, y, 36, '#ffdf7a', 0.34 + 0.1 * Math.sin(time * 3 + phase));
    ctx.save();
    ctx.translate(x, y);
    const flap = 0.25 + 0.75 * Math.abs(Math.sin(time * 19 + phase));
    ctx.fillStyle = 'rgba(255,244,205,0.42)';
    ctx.beginPath(); ctx.ellipse(-8, -7, 9, 4.2 * flap + 0.6, -0.55, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -7, 9, 4.2 * flap + 0.6, 0.55, 0, TAU); ctx.fill();
    const bg = ctx.createRadialGradient(-2.5, -3, 1, 0, 0, 9.5);
    bg.addColorStop(0, '#fffbe6');
    bg.addColorStop(0.45, '#ffe17a');
    bg.addColorStop(1, '#f3ae34');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0, 0, 8.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(-2.8, -3, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFireflies(th, time) {
    for (const f of level.fireflies) {
      if (f.got) continue;
      const fy = f.y + Math.sin(playTime * 2.1 + f.phase) * 6;
      drawFireflyAt(f.x, fy, th, time, f.phase);
    }
  }

  function drawHazards(th, time) {
    for (const h of level.hazards) {
      const x = h.cx, y = h.cy;
      const pulse = 1 + Math.sin(playTime * 4 + h.phase) * 0.07;
      drawGlowDot(x, y, 46 * pulse, '#ff5f8f', 0.3);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(playTime * 0.5 + h.phase);
      for (let k = 0; k < 10; k++) {
        ctx.rotate(TAU / 10);
        ctx.beginPath();
        ctx.moveTo(-5, -h.r * 0.65);
        ctx.lineTo(0, -(h.r + 10 * pulse));
        ctx.lineTo(5, -h.r * 0.65);
        ctx.closePath();
        ctx.fillStyle = '#3c1645';
        ctx.fill();
        ctx.strokeStyle = rgba(th.enemy, 0.62);
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      const bg = ctx.createRadialGradient(-6, -7, 2, 0, 0, h.r + 4);
      bg.addColorStop(0, '#702a68');
      bg.addColorStop(0.6, '#3e1648');
      bg.addColorStop(1, '#1c0a2a');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 0, h.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(th.enemy, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Glowing eye stays upright
      ctx.fillStyle = 'rgba(255,158,182,0.95)';
      ctx.beginPath(); ctx.ellipse(x, y, 7.5, 4.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a0b2e';
      ctx.beginPath(); ctx.ellipse(x, y, 1.9, 3.8, 0, 0, TAU); ctx.fill();
    }
  }

  function drawTrail(th) {
    for (let i = trail.length - 1; i >= 0; i--) {
      const k = 1 - i / trail.length;
      ctx.fillStyle = rgba(th.accent, k * k * 0.22);
      ctx.beginPath();
      ctx.arc(trail[i].x, trail[i].y, 3 + 10 * k, 0, TAU);
      ctx.fill();
    }
  }

  function drawHeroAt(x, y, rot, time, blink, opts) {
    opts = opts || {};
    if (opts.invuln && Math.floor(time * 22) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, y);
    drawGlowDot(0, 0, 56, '#9cffdc', 0.42);
    ctx.rotate(rot);

    // Feet
    ctx.fillStyle = '#2a967a';
    ctx.beginPath();
    ctx.ellipse(-9, 19, 6.5, 5, 0, 0, TAU);
    ctx.ellipse(9, 19, 6.5, 5, 0, 0, TAU);
    ctx.fill();

    // Sprout
    const sway = Math.sin(time * 2.6) * 0.12 + clamp(-(player.vy / 1400), -0.22, 0.22);
    ctx.save();
    ctx.translate(0, -19);
    ctx.rotate(sway);
    ctx.strokeStyle = '#2f9a77';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(-2, -8, -4, -14);
    ctx.stroke();
    drawLeafShape(-4, -14, 16, 6.2, -2.45, '#9cf0a8');
    drawLeafShape(-3, -11, 15, 6, -0.85, '#d4f784');
    ctx.restore();

    // Body
    const bg = ctx.createRadialGradient(-8, -9, 2, 0, 2, 28);
    bg.addColorStop(0, '#e6ffed');
    bg.addColorStop(0.38, '#8df0c3');
    bg.addColorStop(0.85, '#43be9a');
    bg.addColorStop(1, '#2b9a7e');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 22, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(6,38,36,0.92)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Belly and cheeks
    ctx.fillStyle = 'rgba(255,249,210,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 9, 12, 7.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,132,146,0.42)';
    ctx.beginPath(); ctx.arc(-15, 3, 3.4, 0, TAU); ctx.arc(15, 3, 3.4, 0, TAU); ctx.fill();

    // Eyes
    if (blink) {
      ctx.strokeStyle = '#09292b';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, -4); ctx.lineTo(-5, -4);
      ctx.moveTo(5, -4); ctx.lineTo(11, -4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#08272a';
      ctx.beginPath();
      ctx.ellipse(-8, -4, 4.2, 5.6, 0, 0, TAU);
      ctx.ellipse(8, -4, 4.2, 5.6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(-9.5, -6, 1.7, 0, TAU);
      ctx.arc(6.5, -6, 1.7, 0, TAU);
      ctx.fill();
    }

    // Smile
    ctx.strokeStyle = '#09292b';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 3.5, 4.2, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    if (state === 'menu' || state === 'map' || !level) { drawScenic(clock); return; }

    const th = level.theme;
    drawBackdrop(th, camX, camY, clock);
    drawTrees(th, camX, camY, clock);

    const shx = shake > 0 ? (Math.random() * 2 - 1) * shake : 0;
    const shy = shake > 0 ? (Math.random() * 2 - 1) * shake * 0.7 : 0;
    ctx.setTransform(DPR * SC, 0, 0, DPR * SC, -DPR * (camX + shx) * SC, -DPR * (camY + shy) * SC);

    drawStems(th, clock);
    drawPlatform(34, 266, 590, th, clock, 1.3);
    drawPlatform(level.gate.x - 168, level.gate.x + 186, 592, th, clock, 7.7);
    drawGate(th, clock);
    drawWorldMist(th, clock);
    drawSpores(th, clock);

    let hover = -1;
    if (state === 'playing') {
      if (!started) hover = 0;
      else if (!attached && releaseLock <= 0) hover = findAttach(false);
    }
    for (let i = 0; i < level.anchors.length; i++) {
      const a = level.anchors[i];
      drawAnchorAt(a.x, a.y, th, clock, { hover: i === hover, active: i === attachedIdx, pulse: anchorPulse[i] || 0, spinIdx: i });
    }

    drawFireflies(th, clock);
    drawHazards(th, clock);
    drawTrail(th);
    if (attached && level.anchors[attachedIdx]) {
      const a = level.anchors[attachedIdx];
      drawRopeLine(a.x, a.y, player.x, player.y, th);
    }

    const bobY = (state === 'playing' && !started) ? Math.sin(clock * 2.4) * 2 : 0;
    const blink = ((clock + 0.6) % 3.4) < 0.12;
    drawHeroAt(player.x, player.y + bobY, player.rot, clock, blink, { invuln: state === 'playing' && iFrames > 0.05 });

    drawFx();

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255,90,125,' + (hurtFlash * 0.2) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    drawForeground(clock);
  }

  /* ============================================================
     Input
     ============================================================ */

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state !== 'playing' || modal) return;
    e.preventDefault();
    Sound.unlock();
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    beginGrabInput();
  }

  function onPointerUp(e) {
    if (activePointer !== e.pointerId) return;
    activePointer = null;
    if (state !== 'playing') {
      dom.stage.classList.remove('is-grabbing');
      return;
    }
    if (spaceHeld) { grabHeld = true; autoHold = false; }
    else endGrabInput();
  }

  function onKeyDown(e) {
    const tag = e.target && e.target.tagName;
    if (e.code === 'Space') {
      if (state === 'playing' && !modal) {
        if (tag === 'BUTTON' || tag === 'A') blurActive();
        e.preventDefault();
        Sound.unlock();
        if (!spaceHeld) {
          spaceHeld = true;
          autoHold = false;
          beginGrabInput();
        }
      }
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (modal === 'how') { e.preventDefault(); closeHow(); return; }
      if (state === 'playing') { e.preventDefault(); pauseGame(); return; }
      if (state === 'paused') { e.preventDefault(); resumeGame(); return; }
      if (state === 'map') { e.preventDefault(); goMenu(); return; }
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      Sound.unlock();
      toggleSound();
      return;
    }
    if (e.code === 'KeyR') {
      if ((state === 'playing' || state === 'paused') && modal !== 'how') {
        e.preventDefault();
        restartLevel();
      }
    }
  }

  function onKeyUp(e) {
    if (e.code !== 'Space') return;
    if (spaceHeld && state === 'playing' && !modal) e.preventDefault();
    if (!spaceHeld) return;
    spaceHeld = false;
    if (state !== 'playing' || modal) return;
    if (activePointer !== null) { grabHeld = true; autoHold = false; return; }
    autoHold = false;
    endGrabInput();
  }

  function bindClick(id, fn, silent) {
    const el = $(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      Sound.unlock();
      if (!silent) Sound.click();
      fn(e);
    });
  }

  function bindEvents() {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', () => Sound.unlock(), true);

    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => window.setTimeout(resize, 120));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state === 'playing' && !modal) pauseGame();
    });

    bindClick('btn-continue', () => startLevel(Number(dom.btnContinue.dataset.next) || 1));
    bindClick('btn-open-map', openMap);
    bindClick('btn-open-how', openHow);
    bindClick('btn-map-close', goMenu);
    bindClick('btn-resume', resumeGame);
    bindClick('btn-pause-restart', restartLevel);
    bindClick('btn-pause-map', openMap);
    bindClick('btn-pause-how', openHow);
    bindClick('btn-retry', restartLevel);
    bindClick('btn-win-replay', restartLevel);
    bindClick('btn-win-map', openMap);
    bindClick('btn-lost-map', openMap);
    bindClick('btn-next', () => {
      if (!winResult) return;
      if (winResult.final) openMap();
      else startLevel(winResult.level + 1);
    });
    bindClick('btn-how-close', closeHow);

    [dom.btnHudSound, dom.btnMenuSound, dom.btnPauseSound].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        Sound.unlock();
        toggleSound();
      });
    });

    dom.btnHudMap.addEventListener('click', () => { Sound.click(); openMap(); });
    dom.btnHudPause.addEventListener('click', () => { Sound.click(); pauseGame(); });

    dom.chapters.addEventListener('click', (e) => {
      const card = e.target.closest ? e.target.closest('.level-card') : null;
      if (!card || card.disabled) return;
      Sound.unlock();
      Sound.click();
      const lv = Number(card.dataset.level);
      if (lv >= 1 && lv <= LEVEL_COUNT) startLevel(lv);
    });

    dom.btnMapPrev.addEventListener('click', () => {
      if (mapChapter <= 0) return;
      Sound.unlock(); Sound.click();
      showMapChapter(mapChapter - 1);
    });
    dom.btnMapNext.addEventListener('click', () => {
      if (mapChapter >= CHAPTERS.length - 1) return;
      Sound.unlock(); Sound.click();
      showMapChapter(mapChapter + 1);
    });
    dom.btnMapCurrent.addEventListener('click', () => {
      if (mapChapter === mapFocusChapter()) return;
      Sound.unlock(); Sound.click();
      showMapChapter(mapFocusChapter());
    });
    dom.mapChapter.addEventListener('change', () => {
      Sound.unlock(); Sound.click();
      showMapChapter(Number(dom.mapChapter.value) || 0);
    });

    dom.overlayPause.addEventListener('click', (e) => { if (e.target === dom.overlayPause) resumeGame(); });
    dom.overlayHow.addEventListener('click', (e) => { if (e.target === dom.overlayHow) closeHow(); });
  }

  /* ============================================================
     Main loop + debug hooks
     ============================================================ */

  function frame(tsMs) {
    window.requestAnimationFrame(frame);
    const now = tsMs / 1000;
    let dt = lastTs ? now - lastTs : 0.016;
    lastTs = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    clock += dt;

    if (state === 'playing' && !modal) {
      acc += dt;
      let steps = 0;
      while (acc >= SUB && steps < 8 && state === 'playing') {
        physicsStep(SUB);
        acc -= SUB;
        steps++;
      }
      if (steps >= 8) acc = 0;
    } else {
      acc = 0;
    }

    if (state !== 'paused') updateFx(dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 46);
    if (hurtFlash > 0 && state !== 'paused') hurtFlash = Math.max(0, hurtFlash - dt * 2.4);
    if (state === 'playing' || state === 'won' || state === 'lost') updateCamera(dt, false);

    render();
  }

  function autoPlay(num, opts) {
    opts = opts || {};
    const maxTime = opts.time || 180;
    const god = opts.god === true;
    const prevSilent = debugSilent;
    if (opts.silent !== false) debugSilent = true;
    const saveSnapshot = JSON.stringify(save);
    const keep = opts.keep === true;
    const trace = opts.trace ? [] : null;

    startLevel(num);
    runId++;
    hideBanner(); hideHint();
    debugGod = god;
    let steps = Math.max(1, Math.round(maxTime / SUB));
    let attachCount = 0;
    let fallCount = 0;

    for (let i = 0; i < steps && state === 'playing'; i++) {
      if (!started) {
        spaceHeld = true;
        autoHold = false;
        beginGrabInput();
      } else if (attached) {
        const a = level.anchors[attachedIdx];
        const dx = player.x - a.x;
        if (dx > ropeLen * 0.26 && player.vy < -20) {
          autoHold = false;
          spaceHeld = false;
          grabHeld = false;
          releaseRope(true);
        }
      } else {
        autoHold = false;
        spaceHeld = true;
        grabHeld = true;
      }

      const wasAttached = attached;
      const wasAuto = autoHold;
      const wasY = player.y;
      physicsStep(SUB);
      if (attached && !wasAttached) attachCount++;
      if (player.y < wasY - 60 && attached && attachCount > 0) fallCount++;
      if (trace && trace.length < 700 && (attached !== wasAttached || autoHold !== wasAuto || i % 30 === 0)) {
        trace.push({
          t: +playTime.toFixed(2), att: attached ? attachedIdx : -1, auto: autoHold,
          x: Math.round(player.x), y: Math.round(player.y), vx: Math.round(player.vx), vy: Math.round(player.vy),
          rope: Math.round(ropeLen), hearts,
        });
      }
    }

    const result = {
      level: Number(num), cleared: state === 'won', state,
      time: Number(playTime.toFixed(2)), flies, totalFlies: level.totalFlies, hearts,
      score, stars: state === 'won' && winResult ? winResult.stars : 0,
      attachments: attachCount, x: Math.round(player.x), gateX: Math.round(level.gate.x),
    };
    if (trace) result.trace = trace;

    if (keep) {
      debugGod = false;
      debugSilent = prevSilent;
      spaceHeld = false; grabHeld = false; autoHold = false; activePointer = null;
      attached = false; attachedIdx = -1;
      dom.stage.classList.remove('is-grabbing');
      hideHint(); hideBanner();
      if (state === 'playing') { runId++; goMenu(); }
      return result;
    }

    // Debug runs never change real progress.
    runId++;
    debugGod = false;
    debugSilent = prevSilent;
    save = JSON.parse(saveSnapshot);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) { /* ignore */ }
    spaceHeld = false; grabHeld = false; autoHold = false; activePointer = null;
    attached = false; attachedIdx = -1;
    dom.stage.classList.remove('is-grabbing');
    hideHint(); hideBanner();
    goMenu();
    return result;
  }

  window.Mosslight = {
    levelCount: LEVEL_COUNT,
    chapterCount: CHAPTERS.length,
    levelInfo(num) {
      const info = buildLevel(num);
      return {
        id: info.id, name: info.name, chapter: info.chapter.name, chapterNo: info.chapter.no,
        anchors: info.anchorCount, hazards: info.hazards.length, fireflies: info.totalFlies, par: info.par,
      };
    },
    startLevel,
    press() { if (state === 'playing' && !modal) { spaceHeld = true; autoHold = false; beginGrabInput(); } },
    release() { spaceHeld = false; if (state === 'playing' && !modal) { autoHold = false; endGrabInput(); } },
    step(dt) { physicsStep(dt || SUB); updateFx(dt || SUB); },
    snapshot() {
      return {
        state, modal, level: currentLevel, started, attached, attachedIdx, ropeLen, checkpointIdx,
        anchorX: level && attachedIdx >= 0 ? level.anchors[attachedIdx].x : null,
        anchorY: level && attachedIdx >= 0 ? level.anchors[attachedIdx].y : null,
        autoHold, grabHeld, lastReleaseIdx,
        x: player.x, y: player.y, vx: player.vx, vy: player.vy, score, flies, hearts, chain, multiplier,
        time: playTime, totalFlies: level ? level.totalFlies : 0, gateX: level ? level.gate.x : 0, fx: fx.length,
      };
    },
    autoPlay,
  };

  /* ============================================================
     Boot
     ============================================================ */

  function init() {
    resize();
    updateMenu();
    updateSoundUI();
    bindEvents();
    state = 'menu';
    level = null;
    setView('menu');
    dom.screenMenu.hidden = false;
    dom.screenMap.hidden = true;
    render();
    window.requestAnimationFrame(frame);
  }

  init();
})();
