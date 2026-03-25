(() => {
  'use strict';

  const SAMPLE_URL = 'https://rajaramaniyer.github.io/harmonium-kannan-orig.wav';
  const REVERB_URL = 'https://rajaramaniyer.github.io/reverb.wav';

  const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextCtor) {
    console.error('Web Audio API is not supported in this browser.');
    return;
  }

  const dom = {
    loadScreen: document.getElementById('loadScreen'),
    loadBtn: document.getElementById('loadBtn'),
    mainScreen: document.getElementById('mainScreen'),
    statusText: document.getElementById('statusText'),
    statusDot: document.getElementById('statusDot'),
    themeToggle: document.getElementById('themeToggle'),

    keyboard: document.getElementById('keyboard'),

    volLabel: document.getElementById('volLabel'),
    useReverb: document.getElementById('useReverb'),

    cannonStage: document.getElementById('cannonStage'),
    cannonCanvas: document.getElementById('cannonCanvas'),
    angleSlider: document.getElementById('angleSlider'),
    powerSlider: document.getElementById('powerSlider'),
    fireBtn: document.getElementById('fireBtn'),

    transpose: document.getElementById('transpose'),
    rootNote: document.getElementById('rootNote'),
    octave: document.getElementById('octave'),
    stack: document.getElementById('stack'),

    activeSargam: document.getElementById('activeSargam'),
    activeKey: document.getElementById('activeKey'),
    activeNote: document.getElementById('activeNote'),

    recBtn: document.getElementById('recBtn'),
    recBtnText: document.getElementById('recBtnText'),
    saveBtn: document.getElementById('saveBtn'),
    clearBtn: document.getElementById('clearBtn'),
    notationDisplay: document.getElementById('notationDisplay'),
    savedList: document.getElementById('savedList'),
  };

  // === Musical mappings (kept from original app) ===
  const keyboardMap = {
    s: 53,
    S: 53,
    a: 54,
    A: 54,
    '`': 55,
    1: 56,
    q: 57,
    Q: 57,
    2: 58,
    w: 59,
    W: 59,
    e: 60,
    E: 60,
    4: 61,
    r: 62,
    R: 62,
    5: 63,
    t: 64,
    T: 64,
    y: 65,
    Y: 65,
    7: 66,
    u: 67,
    U: 67,
    8: 68,
    i: 69,
    I: 69,
    9: 70,
    o: 71,
    O: 71,
    p: 72,
    P: 72,
    '-': 73,
    '[': 74,
    ']': 76,
    '\\': 77,
    '=': 75,
    "'": 78,
    ';': 79,
  };

  // Sargam mapping - Indian classical note names
  const sargamMap = {
    s: 'Ṃ',
    S: 'Ṃ',
    a: 'Ṃ',
    A: 'Ṃ',
    '`': 'P̣',
    1: 'Ḍ',
    q: 'Ḍ',
    Q: 'Ḍ',
    2: 'Ṇ',
    w: 'Ṇ',
    W: 'Ṇ',
    e: 'S',
    E: 'S',
    4: 'R',
    r: 'R',
    R: 'R',
    5: 'G',
    t: 'G',
    T: 'G',
    y: 'M',
    Y: 'M',
    7: 'M̐',
    u: 'P',
    U: 'P',
    8: 'D',
    i: 'D',
    I: 'D',
    9: 'N',
    o: 'N',
    O: 'N',
    p: 'Ṡ',
    P: 'Ṡ',
    '-': 'Ṙ',
    '[': 'Ṙ',
    '=': 'Ġ',
    ']': 'Ġ',
    '\\': 'Ṁ',
    "'": 'Ṁ',
    ';': 'Ṗ',
  };

  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const baseKeyNames = noteNames;

  // White keys (ordered left to right): `, q, w, e, r, t, y, u, i, o, p, [, ], \\
  // Black keys: 1, 2, 4, 5, 7, 8, 9, -, =
  const keyDefs = [
    { k: '`', type: 'white', sargam: 'P̣' },
    { k: '1', type: 'black', sargam: 'Ḍ' },
    { k: 'q', type: 'white', sargam: 'Ḍ' },
    { k: '2', type: 'black', sargam: 'Ṇ' },
    { k: 'w', type: 'white', sargam: 'Ṇ' },
    { k: 'e', type: 'white', sargam: 'S' },
    { k: '4', type: 'black', sargam: 'R' },
    { k: 'r', type: 'white', sargam: 'R' },
    { k: '5', type: 'black', sargam: 'G' },
    { k: 't', type: 'white', sargam: 'G' },
    { k: 'y', type: 'white', sargam: 'M' },
    { k: '7', type: 'black', sargam: 'M̐' },
    { k: 'u', type: 'white', sargam: 'P' },
    { k: '8', type: 'black', sargam: 'D' },
    { k: 'i', type: 'white', sargam: 'D' },
    { k: '9', type: 'black', sargam: 'N' },
    { k: 'o', type: 'white', sargam: 'N' },
    { k: 'p', type: 'white', sargam: 'Ṡ' },
    { k: '-', type: 'black', sargam: 'Ṙ' },
    { k: '[', type: 'white', sargam: 'Ṙ' },
    { k: '=', type: 'black', sargam: 'Ġ' },
    { k: ']', type: 'white', sargam: 'Ġ' },
    { k: '\\', type: 'white', sargam: 'Ṁ' },
  ];

  const WHITE_W = 44;
  const BLACK_W = 28;

  function computeKeyPositions() {
    let wCount = 0;
    let lastWhiteX = -1;
    for (const kd of keyDefs) {
      if (kd.type === 'white') {
        kd._x = wCount * WHITE_W;
        lastWhiteX = kd._x;
        wCount++;
      } else {
        // Black keys sit between the previous and next white key
        kd._x = lastWhiteX + WHITE_W - BLACK_W / 2 - 2;
      }
    }
    return wCount;
  }

  // === App state ===
  const state = {
    isRecording: false,
    currentNotation: '',
    savedRecordings: [],

    transpose: 0,
    useReverb: false,
    currentOctave: 4, // matches the UI default shown in index.html
    stackCount: 0,
    volumePercent: 30,

    pressedKeys: new Set(),
    keyElements: new Map(),

    audio: {
      context: null,
      audioBuffer: null,
      gainNode: null,
      reverbNode: null,

      sourceNodes: [],
      sourceNodeState: [],
      baseKeyMap: new Array(128),
      keyMap: new Array(128),
    },
    audioReady: false,
  };

  const octaveMap = [-36, -24, -12, 0, 12, 24, 36];

  // Grapheme-safe splitting so diacritics don't get torn off.
  const segmenter =
    typeof Intl !== 'undefined' && typeof Intl.Segmenter !== 'undefined'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : null;

  function splitGraphemes(str) {
    if (!str) return [];
    if (segmenter) return Array.from(segmenter.segment(str), (s) => s.segment);
    return Array.from(str);
  }

  function setStatus(text, live) {
    dom.statusText.textContent = text;
    dom.statusDot.classList.toggle('live', !!live);
  }

  // === Theme ===
  const THEME_KEY = 'harmonium-app.theme';

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === 'dark';
    dom.themeToggle.setAttribute('aria-pressed', String(isDark));
    dom.themeToggle.querySelector('.theme-toggle-text').textContent = isDark ? 'Light' : 'Dark';
    dom.themeToggle.querySelector('.theme-toggle-icon').textContent = isDark ? '◐' : '◑';
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return applyTheme(saved);
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    applyTheme(prefersLight ? 'light' : 'dark');
  }

  function toggleTheme() {
    const curr = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const next = curr === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  // === Keyboard UI ===
  function buildKeyboard() {
    dom.keyboard.innerHTML = '';
    state.keyElements.clear();

    const totalWhites = computeKeyPositions();
    dom.keyboard.style.width = `${totalWhites * WHITE_W}px`;

    for (const kd of keyDefs) {
      const el = document.createElement('div');
      el.className = `key ${kd.type}`;
      el.style.left = `${kd._x}px`;
      el.setAttribute('data-key', kd.k);

      const lbl = document.createElement('div');
      lbl.className = 'key-label';
      lbl.textContent = kd.k === '\\' ? '\\' : kd.k;

      const sarg = document.createElement('div');
      sarg.className = 'key-sargam';
      sarg.textContent = kd.sargam;

      el.appendChild(sarg);
      el.appendChild(lbl);

      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try {
          el.setPointerCapture(e.pointerId);
        } catch {}
        pressKey(kd.k);
      });

      const release = (e) => {
        e.preventDefault();
        releaseKey(kd.k);
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {}
      };

      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);

      el.addEventListener('pointerleave', (e) => {
        if (e.buttons === 0) releaseKey(kd.k);
      });

      dom.keyboard.appendChild(el);
      state.keyElements.set(kd.k, el);
    }
  }

  function updateDisplay(keyChar) {
    dom.activeKey.textContent = keyChar === '\\' ? '\\' : keyChar.toUpperCase();
    dom.activeSargam.textContent = sargamMap[keyChar] || '—';

    const midiBase = keyboardMap[keyChar];
    if (typeof midiBase === 'number') {
      const midi = midiBase + octaveMap[state.currentOctave];
      const classIndex = ((midi % 12) + 12) % 12;
      dom.activeNote.textContent = noteNames[classIndex] || '—';
    } else {
      dom.activeNote.textContent = '—';
    }
  }

  function clearDisplay() {
    if (state.pressedKeys.size > 0) return;
    dom.activeKey.textContent = '—';
    dom.activeSargam.textContent = '—';
    dom.activeNote.textContent = '—';
  }

  // === Audio ===
  const MIDDLE_C = 60;
  const ROOT_KEY = 62;

  function setVolumeReadout(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    dom.volLabel.textContent = `${Math.round(clamped)}%`;
    state.volumePercent = clamped;
  }

  function applyGainPercent(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    if (!state.audio.gainNode) return;
    state.audio.gainNode.gain.value = clamped / 100;
  }

  // === Cannon volume control (projectile motion) ===
  const cannon = {
    angleDeg: Number(dom.angleSlider?.value ?? 38),
    power: Number(dom.powerSlider?.value ?? 420), // pixels per second
    isAnimating: false,
    rafId: null,
    autoTimer: null,

    // Drawing parameters (computed on resize)
    dpr: 1,
    w: 0,
    h: 0,
    groundY: 0,
    muzzleX: 0,
    muzzleY: 0,
    muzzleHeight: 0,
    paddingLeft: 28,
    paddingRight: 18,

    // Cached prediction (px units)
    lastPrediction: null,
  };

  const GRAVITY = 980; // px/s^2 (scaled for UI feel)
  const BALL_RADIUS = 9; // px
  const PREDICTION_DOTS = 44;

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function getCanvasSize() {
    const stage = dom.cannonStage;
    const rect = stage.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(140, rect.height);
    return { w, h };
  }

  function resizeCannonCanvas() {
    if (!dom.cannonCanvas) return;
    const { w, h } = getCanvasSize();
    cannon.w = w;
    cannon.h = h;
    cannon.dpr = window.devicePixelRatio || 1;

    dom.cannonCanvas.width = Math.floor(w * cannon.dpr);
    dom.cannonCanvas.height = Math.floor(h * cannon.dpr);
    dom.cannonCanvas.style.width = `${w}px`;
    dom.cannonCanvas.style.height = `${h}px`;

    cannon.groundY = Math.round(h - 26);
    cannon.muzzleX = cannon.paddingLeft + 36;
    cannon.muzzleHeight = Math.round(76);
    cannon.muzzleY = cannon.groundY - cannon.muzzleHeight;
  }

  function volumePercentFromLandingX(landingX) {
    const left = cannon.muzzleX; // volume 0 begins at muzzle
    const right = cannon.w - cannon.paddingRight;
    const pct = ((landingX - left) / (right - left)) * 100;
    return clamp(pct, 0, 100);
  }

  function computeTrajectory(angleDeg, power) {
    const theta = (angleDeg * Math.PI) / 180;
    const v = Math.max(1, power);
    const vx = v * Math.cos(theta);
    const vy = v * Math.sin(theta);
    const y0 = cannon.muzzleHeight;

    // If vy is near 0, the ball basically "drops": still handle gracefully.
    const disc = vy * vy + 2 * GRAVITY * y0;
    const tLand = (vy + Math.sqrt(Math.max(0, disc))) / GRAVITY;

    const landingX = cannon.muzzleX + vx * tLand;
    const landingYHeight = 0; // by definition
    const volumePercent = volumePercentFromLandingX(landingX);

    const points = [];
    for (let i = 0; i <= PREDICTION_DOTS; i++) {
      const t = (tLand * i) / PREDICTION_DOTS;
      const x = cannon.muzzleX + vx * t;
      const yHeight = y0 + vy * t - 0.5 * GRAVITY * t * t;
      if (yHeight < 0) break;
      const y = cannon.groundY - yHeight;
      points.push({ x, y, t });
    }

    return {
      theta,
      v,
      vx,
      vy,
      tLand,
      landingX,
      landingYHeight,
      volumePercent,
      points,
    };
  }

  function clearCannon() {
    const ctx = dom.cannonCanvas.getContext('2d');
    ctx.clearRect(0, 0, dom.cannonCanvas.width, dom.cannonCanvas.height);
  }

  function drawCannon() {
    if (!dom.cannonCanvas) return;
    const ctx = dom.cannonCanvas.getContext('2d');
    const { dpr } = cannon;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background (transparent canvas sits on a panel)
    ctx.clearRect(0, 0, cannon.w, cannon.h);

    // Ground
    ctx.strokeStyle = 'rgba(163, 169, 190, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cannon.paddingLeft - 2, cannon.groundY);
    ctx.lineTo(cannon.w - cannon.paddingRight, cannon.groundY);
    ctx.stroke();

    // Prediction
    const pred = cannon.lastPrediction || computeTrajectory(cannon.angleDeg, cannon.power);
    cannon.lastPrediction = pred;

    ctx.fillStyle = 'rgba(231, 177, 74, 1)';
    pred.points.forEach((p, i) => {
      const fade = 1 - i / Math.max(1, pred.points.length - 1);
      const alpha = 0.08 + fade * 0.28;
      ctx.fillStyle = `rgba(231, 177, 74, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Landing marker
    const landingX = pred.landingX;
    ctx.strokeStyle = 'rgba(231, 177, 74, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(landingX, cannon.groundY);
    ctx.lineTo(landingX, cannon.groundY + 8);
    ctx.stroke();

    // Cannon (flat, premium)
    const theta = pred.theta;
    const barrelLen = 64;
    const pivotX = cannon.muzzleX - 10;
    const pivotY = cannon.muzzleY + 6;

    // Base
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.strokeStyle = 'rgba(231, 177, 74, 0.18)';
    ctx.lineWidth = 1.5;
    const baseW = 50;
    const baseH = 18;
    ctx.beginPath();
    roundRect(ctx, pivotX - baseW / 2, cannon.groundY - baseH + 2, baseW, baseH, 8);
    ctx.fill();
    ctx.stroke();

    // Barrel
    const muzzleX = cannon.muzzleX;
    const endX = muzzleX + barrelLen * Math.cos(theta);
    const endY = cannon.muzzleY + 4 - barrelLen * Math.sin(theta);

    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.80)';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(muzzleX, cannon.muzzleY + 4);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Muzzle point
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.beginPath();
    ctx.arc(muzzleX, cannon.muzzleY + 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function stopCannonAnimation() {
    cannon.isAnimating = false;
    if (cannon.rafId) cancelAnimationFrame(cannon.rafId);
    cannon.rafId = null;
    if (cannon.autoTimer) {
      clearTimeout(cannon.autoTimer);
      cannon.autoTimer = null;
    }
  }

  function onCannonParamsChanged({ auto } = { auto: false }) {
    cannon.angleDeg = Number(dom.angleSlider.value);
    cannon.power = Number(dom.powerSlider.value);

    const pred = computeTrajectory(cannon.angleDeg, cannon.power);
    cannon.lastPrediction = pred;
    setVolumeReadout(pred.volumePercent);
    drawCannon();

    if (!auto) return;
    // Auto-fire (throttled) for satisfying feedback.
    if (cannon.autoTimer) clearTimeout(cannon.autoTimer);
    cannon.autoTimer = setTimeout(() => {
      fireCannon({ auto: true });
    }, 200);
  }

  function drawCannonBaseForAnimation(ctx, pred, t) {
    // Draw ground + prediction (faint) each frame, then the ball.
    ctx.setTransform(cannon.dpr, 0, 0, cannon.dpr, 0, 0);
    ctx.clearRect(0, 0, cannon.w, cannon.h);

    ctx.strokeStyle = 'rgba(163, 169, 190, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cannon.paddingLeft - 2, cannon.groundY);
    ctx.lineTo(cannon.w - cannon.paddingRight, cannon.groundY);
    ctx.stroke();

    const dots = pred.points;
    dots.forEach((p, i) => {
      const fade = 1 - i / Math.max(1, dots.length - 1);
      const alpha = 0.04 + fade * 0.14;
      ctx.fillStyle = `rgba(231, 177, 74, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    const landingX = pred.landingX;
    ctx.strokeStyle = 'rgba(231, 177, 74, 0.30)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(landingX, cannon.groundY);
    ctx.lineTo(landingX, cannon.groundY + 8);
    ctx.stroke();

    // Cannon visuals (no extra glow)
    const theta = pred.theta;
    const barrelLen = 64;
    const pivotX = cannon.muzzleX - 10;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.strokeStyle = 'rgba(231, 177, 74, 0.18)';
    ctx.lineWidth = 1.5;
    const baseW = 50;
    const baseH = 18;
    roundRect(ctx, pivotX - baseW / 2, cannon.groundY - baseH + 2, baseW, baseH, 8);
    ctx.fill();
    ctx.stroke();

    const endX = cannon.muzzleX + barrelLen * Math.cos(theta);
    const endY = cannon.muzzleY + 4 - barrelLen * Math.sin(theta);

    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.80)';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cannon.muzzleX, cannon.muzzleY + 4);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
    ctx.beginPath();
    ctx.arc(cannon.muzzleX, cannon.muzzleY + 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBall(ctx, x, y) {
    const r = BALL_RADIUS;
    // Shadow on ground
    const shadowAlpha = 0.16 + 0.18 * clamp((cannon.groundY - y) / 60, 0, 1);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, cannon.groundY + 2, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ball fill with subtle highlight
    const grad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 1, x, y, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.55, 'rgba(231, 177, 74, 0.92)');
    grad.addColorStop(1, 'rgba(120, 78, 10, 0.20)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(231, 177, 74, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function fireCannon({ auto } = { auto: false }) {
    // `auto` is currently unused, but kept for clarity with callers.
    fireCannonInternal();
  }

  function fireCannonInternal() {
    if (cannon.isAnimating) stopCannonAnimation();
    const pred = computeTrajectory(cannon.angleDeg, cannon.power);
    cannon.lastPrediction = pred;
    setVolumeReadout(pred.volumePercent);

    const t0 = performance.now();
    let applied = false;
    cannon.isAnimating = true;

    const ctx = dom.cannonCanvas.getContext('2d');

    function frame() {
      if (!cannon.isAnimating) return;

      const now = performance.now();
      const t = (now - t0) / 1000;

      drawCannonBaseForAnimation(ctx, pred, t);

      if (t >= pred.tLand) {
        if (!applied) {
          applied = true;
          applyGainPercent(pred.volumePercent);
        }

        const bounceDur = 0.22;
        const te = t - pred.tLand;
        if (te <= bounceDur) {
          const progress = te / bounceDur;
          const bounce = 10 * Math.sin(Math.min(1, progress) * Math.PI);
          drawBall(ctx, pred.landingX, cannon.groundY - bounce);
          cannon.rafId = requestAnimationFrame(frame);
          return;
        }

        cannon.isAnimating = false;
        cannon.rafId = null;
        drawCannon();
        return;
      }

      const x = cannon.muzzleX + pred.vx * t;
      const yHeight = cannon.muzzleHeight + pred.vy * t - 0.5 * GRAVITY * t * t;
      const y = cannon.groundY - yHeight;
      drawBall(ctx, x, y);

      cannon.rafId = requestAnimationFrame(frame);
    }

    cannon.rafId = requestAnimationFrame(frame);
  }

  function setSourceNode(i) {
    const { context, gainNode, reverbNode, audioBuffer } = state.audio;
    if (!context) return;
    if (!audioBuffer) return;

    // If it is currently playing, stop it before rebuilding.
    if (state.audio.sourceNodes[i] != null && state.audio.sourceNodeState[i] === 1) {
      try {
        state.audio.sourceNodes[i].stop(0);
      } catch {}
    }

    state.audio.sourceNodeState[i] = 0;
    state.audio.sourceNodes[i] = context.createBufferSource();

    if (state.useReverb && reverbNode) {
      state.audio.sourceNodes[i].connect(gainNode).connect(reverbNode);
    } else {
      state.audio.sourceNodes[i].connect(gainNode).connect(context.destination);
    }

    state.audio.sourceNodes[i].buffer = audioBuffer;
    state.audio.sourceNodes[i].loop = true;
    state.audio.sourceNodes[i].loopStart = 0.5;

    const detuneSemitones = state.audio.keyMap[i];
    if (detuneSemitones !== 0) {
      state.audio.sourceNodes[i].detune.value = detuneSemitones * 100;
    }
  }

  function initKeyMapsAndSources() {
    if (!state.audio.audioBuffer || !state.audio.context) return;

    // Same mapping math as the original app.
    const startKey = (MIDDLE_C - 124) + (ROOT_KEY - MIDDLE_C);

    for (let i = 0; i < 128; i++) {
      state.audio.baseKeyMap[i] = startKey + i;
      state.audio.keyMap[i] = state.audio.baseKeyMap[i] + state.transpose;
    }

    // Rebuild buffer sources using the current keyMap. setSourceNode() is responsible for stopping
    // any currently-playing sources and resetting internal state.
    for (let i = 0; i < state.audio.keyMap.length; i++) {
      setSourceNode(i);
    }

    state.audioReady = true;
  }

  function noteOn(midiNote) {
    const { sourceNodes, sourceNodeState } = state.audio;
    const contextReady = !!state.audio.audioBuffer && state.audioReady;
    if (!contextReady) return;

    const i = midiNote + octaveMap[state.currentOctave];
    if (i < sourceNodes.length && sourceNodeState[i] === 0) {
      sourceNodes[i].start(0);
      sourceNodeState[i] = 1;
    }

    for (let c = 1; c <= state.stackCount; c++) {
      const j = midiNote + octaveMap[state.currentOctave + c];
      if (j < sourceNodes.length && sourceNodeState[j] === 0) {
        sourceNodes[j].start(0);
        sourceNodeState[j] = 1;
      }
    }
  }

  function noteOff(midiNote) {
    const { sourceNodes } = state.audio;
    if (!state.audio.audioBuffer || !state.audioReady) return;

    const i = midiNote + octaveMap[state.currentOctave];
    if (i < sourceNodes.length) setSourceNode(i);

    for (let c = 1; c <= state.stackCount; c++) {
      const j = midiNote + octaveMap[state.currentOctave + c];
      if (j < sourceNodes.length) setSourceNode(j);
    }
  }

  function pressKey(keyChar) {
    if (state.pressedKeys.has(keyChar)) return;
    state.pressedKeys.add(keyChar);

    const midiBase = keyboardMap[keyChar];
    if (typeof midiBase === 'number') noteOn(midiBase);

    const el = state.keyElements.get(keyChar);
    if (el) el.classList.add('pressed');

    updateDisplay(keyChar);

    if (state.isRecording && sargamMap[keyChar]) {
      addToNotation(sargamMap[keyChar]);
    }
  }

  function releaseKey(keyChar) {
    if (!state.pressedKeys.has(keyChar)) return;
    state.pressedKeys.delete(keyChar);

    const midiBase = keyboardMap[keyChar];
    if (typeof midiBase === 'number') noteOff(midiBase);

    const el = state.keyElements.get(keyChar);
    if (el) el.classList.remove('pressed');

    clearDisplay();
  }

  // === Recorder ===
  function splitNotationForDisplay(notation) {
    // Each symbol comes from sargamMap values; grapheme splitting keeps diacritics intact.
    const notes = splitGraphemes(notation);
    return notes;
  }

  function renderNotation() {
    const notes = splitNotationForDisplay(state.currentNotation);
    dom.notationDisplay.innerHTML = '';

    const frag = document.createDocumentFragment();
    notes.forEach((sym, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'notation-sep';
        sep.textContent = '|';
        frag.appendChild(sep);
      }

      const span = document.createElement('span');
      span.textContent = sym;
      frag.appendChild(span);
    });

    if (state.isRecording) {
      const cursor = document.createElement('span');
      cursor.className = 'notation-cursor';
      frag.appendChild(cursor);
    }

    dom.notationDisplay.appendChild(frag);
  }

  function addToNotation(symbol) {
    state.currentNotation += symbol;
    renderNotation();
  }

  function removeLastNotation() {
    if (!state.currentNotation) return;
    const notes = splitNotationForDisplay(state.currentNotation);
    notes.pop();
    state.currentNotation = notes.join('');
    renderNotation();
  }

  function clearCurrent() {
    state.currentNotation = '';
    renderNotation();
  }

  function toggleRecording() {
    state.isRecording = !state.isRecording;
    dom.recBtn.classList.toggle('active', state.isRecording);
    dom.recBtn.setAttribute('aria-pressed', String(state.isRecording));
    dom.recBtnText.textContent = state.isRecording ? 'Stop' : 'Record';
    renderNotation();
  }

  function renderSaved() {
    dom.savedList.innerHTML = '';
    state.savedRecordings.forEach((rec, idx) => {
      const item = document.createElement('div');
      item.className = 'recorded-item';

      const idxEl = document.createElement('span');
      idxEl.className = 'rec-idx';
      idxEl.textContent = `#${idx + 1}`;

      const notesEl = document.createElement('span');
      notesEl.className = 'rec-notes';
      notesEl.textContent = rec;

      const del = document.createElement('button');
      del.className = 'rec-del';
      del.type = 'button';
      del.textContent = '✕';
      del.dataset.idx = String(idx);
      del.setAttribute('aria-label', `Delete recording #${idx + 1}`);

      item.appendChild(idxEl);
      item.appendChild(notesEl);
      item.appendChild(del);

      dom.savedList.appendChild(item);
    });
  }

  function saveRecording() {
    if (!state.currentNotation.trim()) return;
    state.savedRecordings.push(state.currentNotation);
    renderSaved();
    clearCurrent();
  }

  function deleteSaved(idx) {
    state.savedRecordings.splice(idx, 1);
    renderSaved();
  }

  // === Tuning controls ===
  function syncTransposeUI() {
    dom.transpose.textContent = String(state.transpose);
    const idx = state.transpose >= 0 ? state.transpose % 12 : state.transpose + 12;
    dom.rootNote.textContent = baseKeyNames[idx];
  }

  function shiftSemitone(delta) {
    const next = state.transpose + delta;
    if (next < -11 || next > 11) return;
    state.transpose = next;
    syncTransposeUI();

    if (state.audio.audioBuffer && state.audio.context) initKeyMapsAndSources();
  }

  function shiftOctave(delta) {
    const next = state.currentOctave + delta;
    if (next < 0 || next > 6) return;
    state.currentOctave = next;

    dom.octave.textContent = String(state.currentOctave);

    // Keep reeds stack valid.
    if (state.currentOctave + state.stackCount > 6) {
      state.stackCount = 6 - state.currentOctave;
      dom.stack.textContent = String(state.stackCount);
    }

    if (state.audio.audioBuffer && state.audio.context) initKeyMapsAndSources();
  }

  function changeStack(delta) {
    const next = Math.max(0, Math.min(6 - state.currentOctave, state.stackCount + delta));
    state.stackCount = next;
    dom.stack.textContent = String(state.stackCount);

    if (state.audio.audioBuffer && state.audio.context) initKeyMapsAndSources();
  }

  // === Loading + Audio init ===
  async function fetchArrayBuffer(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load: ${url}`);
    return await res.arrayBuffer();
  }

  function decodeAudioData(buffer) {
    return new Promise((resolve, reject) => {
      const { context } = state.audio;
      if (!context) return reject(new Error('AudioContext not initialized.'));
      context.decodeAudioData(
        buffer,
        (decoded) => resolve(decoded),
        (err) => reject(err)
      );
    });
  }

  async function initReverbNode() {
    state.audio.reverbNode = state.audio.context.createConvolver();
    try {
      const arrayBuffer = await fetchArrayBuffer(REVERB_URL);
      const decoded = await decodeAudioData(arrayBuffer);
      state.audio.reverbNode.buffer = decoded;
      state.audio.reverbNode.connect(state.audio.context.destination);
    } catch (e) {
      console.error('Reverb init failed:', e);
      state.audio.reverbNode = null;
    }
  }

  async function startLoad() {
    // UI swap
    dom.loadScreen.style.display = 'none';
    dom.mainScreen.hidden = false;

    state.audioReady = false;
    state.pressedKeys.clear();

    // Audio core
    state.audio.context = new AudioContextCtor();
    state.audio.gainNode = state.audio.context.createGain();
    setVolumeReadout(state.volumePercent);
    applyGainPercent(state.volumePercent);
    state.audio.gainNode.connect(state.audio.context.destination);

    buildKeyboard();
    syncTransposeUI();
    dom.octave.textContent = String(state.currentOctave);
    dom.stack.textContent = String(state.stackCount);

    // Set up the projectile cannon after the UI is visible.
    resizeCannonCanvas();
    onCannonParamsChanged({ auto: false });
    applyGainPercent(state.volumePercent);

    // Status
    setStatus('LOADING…', false);

    // Warm-up reverb in background
    initReverbNode();

    // Load sample
    try {
      const arrayBuffer = await fetchArrayBuffer(SAMPLE_URL);
      state.audio.audioBuffer = await decodeAudioData(arrayBuffer);
      initKeyMapsAndSources();
      setStatus('READY', true);
    } catch (e) {
      console.error('Sample init failed:', e);
      setStatus('FAILED', false);
    }
  }

  // === Event wiring ===
  dom.loadBtn.addEventListener('click', startLoad);
  dom.themeToggle.addEventListener('click', toggleTheme);

  dom.angleSlider.addEventListener('input', () => {
    onCannonParamsChanged({ auto: true });
  });

  dom.powerSlider.addEventListener('input', () => {
    onCannonParamsChanged({ auto: true });
  });

  dom.fireBtn.addEventListener('click', () => {
    fireCannon({ auto: false });
  });

  dom.useReverb.addEventListener('change', () => {
    state.useReverb = dom.useReverb.checked;
    if (state.audio.audioBuffer && state.audio.context) initKeyMapsAndSources();
  });

  dom.savedList.addEventListener('click', (e) => {
    const btn = e.target.closest('button.rec-del');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (Number.isFinite(idx)) deleteSaved(idx);
  });

  dom.recBtn.addEventListener('click', toggleRecording);
  dom.saveBtn.addEventListener('click', saveRecording);
  dom.clearBtn.addEventListener('click', clearCurrent);

  // Stepper buttons via event delegation
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-step][data-delta]');
    if (!btn) return;
    const step = btn.dataset.step;
    const delta = Number(btn.dataset.delta);
    if (!Number.isFinite(delta)) return;

    if (step === 'transpose') shiftSemitone(delta);
    if (step === 'octave') shiftOctave(delta);
    if (step === 'stack') changeStack(delta);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key;

    if (Object.prototype.hasOwnProperty.call(keyboardMap, key)) {
      e.preventDefault();
      pressKey(key);
    }

    if (key === 'Backspace') {
      e.preventDefault();
      removeLastNotation();
    }

    if (key === 'Delete') {
      e.preventDefault();
      clearCurrent();
    }
  });

  window.addEventListener('keyup', (e) => {
    const key = e.key;
    if (!Object.prototype.hasOwnProperty.call(keyboardMap, key)) return;
    releaseKey(key);
  });

  // Keep cannon preview aligned with canvas size.
  let cannonResizeTimer = null;
  window.addEventListener('resize', () => {
    if (!dom.cannonCanvas) return;
    if (cannonResizeTimer) clearTimeout(cannonResizeTimer);
    cannonResizeTimer = setTimeout(() => {
      resizeCannonCanvas();
      onCannonParamsChanged({ auto: false });
    }, 120);
  });

  // === Boot ===
  initTheme();
  syncTransposeUI();
  dom.octave.textContent = String(state.currentOctave);
  dom.stack.textContent = String(state.stackCount);
  renderNotation();
})();

