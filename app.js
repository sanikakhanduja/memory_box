(() => {
  'use strict';

  /* ======================================================================
     setup
     ====================================================================== */
  const BASE = { w: 1470, h: 800 };
  const CARD_SCALE = 1.15; // make every photo bigger/smaller in one go
  const $ = (s) => document.querySelector(s);
  const board = $('#board');
  const canvas = $('#ropes');
  const g2d = canvas.getContext('2d');
  const slotEl = $('#slot');
  const youEl = $('#you');
  const toastEl = $('#toast');
  const fileIn = $('#file-in');
  const audioIn = $('#audio-in');

  const ICON = {
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  };

  let W = 0, H = 0, U = 1, DPR = 1, portrait = false, SLOT = 250;
  let cards = [];
  let center = null;
  let paused = false;
  const ropes = new Map();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ======================================================================
     persistence (IndexedDB — holds uploaded photo/sound blobs too)
     ====================================================================== */
  const DB = {
    _db: null,
    open() {
      if (this._db) return this._db;
      this._db = new Promise((res, rej) => {
        const r = indexedDB.open('memory-board-2', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      return this._db;
    },
    async get(k) {
      try {
        const db = await this.open();
        return await new Promise((res, rej) => {
          const q = db.transaction('kv').objectStore('kv').get(k);
          q.onsuccess = () => res(q.result);
          q.onerror = () => rej(q.error);
        });
      } catch (e) { return null; }
    },
    async set(k, v) {
      try {
        const db = await this.open();
        await new Promise((res, rej) => {
          const t = db.transaction('kv', 'readwrite');
          t.objectStore('kv').put(v, k);
          t.oncomplete = res;
          t.onerror = () => rej(t.error);
        });
      } catch (e) { console.warn('[board] could not save', e); }
    },
  };
  const CONFIG_SIG = JSON.stringify(window.MEMORIES || []);
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => DB.set('board', { sig: CONFIG_SIG, cards: cards.map((c) => c.data) }), 300);
  }

  /* ======================================================================
     layout
     ====================================================================== */
  function measure() {
    W = innerWidth; H = innerHeight;
    portrait = H > W * 1.15;
    U = portrait ? Math.min(W / BASE.h, H / BASE.w) : Math.min(W / BASE.w, H / BASE.h);
    U = clamp(U, 0.42, 1.7);
    SLOT = 290 * U * (portrait ? 1.3 : 1);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    g2d.setTransform(DPR, 0, 0, DPR, 0, 0);
    document.documentElement.style.setProperty('--u', U.toFixed(4));
    slotEl.style.width = slotEl.style.height = SLOT + 'px';
  }
  // positions are stored as fractions of a landscape screen; portrait swaps axes
  const toScreen = (fx, fy) => (portrait ? { x: fy * W, y: (0.1 + fx * 0.9) * H } : { x: fx * W, y: fy * H });
  const toFrac = (x, y) => (portrait ? { fx: (y / H - 0.1) / 0.9, fy: x / W } : { fx: x / W, fy: y / H });

  function homeTarget(c) {
    const p = toScreen(c.data.x, c.data.y);
    const w = (c.data.w || 150) * U * CARD_SCALE;
    return { x: p.x, y: p.y, w, h: w / (c.data.aspect || 1), r: c.data.rot || 0 };
  }
  // keep the photo's own shape in the centre, so nobody gets cropped
  const centerTarget = (c) => {
    const a = c.data.aspect || 1, s = SLOT * (tour ? 1.45 : 1.12);
    return { x: W / 2, y: H / 2, w: a >= 1 ? s : s * a, h: a >= 1 ? s / a : s, r: 0 };
  };
  const overSlot = (x, y) => Math.abs(x - W / 2) < SLOT / 2 + 8 && Math.abs(y - H / 2) < SLOT / 2 + 8;

  /* ======================================================================
     reading a photo's mood (drives the generated sound)
     ====================================================================== */
  function hashMood(id) {
    const r = rng(hash(id));
    return { h: r() * 360, s: 0.3 + r() * 0.4, l: 0.35 + r() * 0.3 };
  }
  function analyze(img, id) {
    try {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 24;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      cx.drawImage(img, 0, 0, 24, 24);
      const d = cx.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, sat = 0;
      const n = d.length / 4;
      for (let i = 0; i < d.length; i += 4) {
        r += d[i]; g += d[i + 1]; b += d[i + 2];
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        sat += mx ? (mx - mn) / mx : 0;
      }
      r /= n * 255; g /= n * 255; b /= n * 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
      let h = 0;
      if (mx !== mn) {
        const dd = mx - mn;
        h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
        h *= 60;
      }
      return { h, s: sat / n, l };
    } catch (e) {
      return hashMood(id); // cross-origin image without CORS → can't read pixels
    }
  }

  /* ======================================================================
     sound
     ====================================================================== */
  function impulse(ctx, secs, decay) {
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function noise(ctx, secs) {
    const len = Math.floor(ctx.sampleRate * secs);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    return buf;
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const Sound = {
    ctx: null, master: null, analyser: null, verb: null, freq: null, cur: null,

    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended' && !paused) this.ctx.resume();
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 3;
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.82;
      this.master.connect(comp); comp.connect(this.analyser); this.analyser.connect(ctx.destination);
      this.verb = ctx.createConvolver();
      this.verb.buffer = impulse(ctx, 3.4, 2.6);
      const vg = ctx.createGain(); vg.gain.value = 0.5;
      this.verb.connect(vg); vg.connect(this.master);
      this.freq = new Uint8Array(this.analyser.frequencyBinCount);
      return ctx;
    },

    // audio players are reused, so phones that only allow sound after a tap
    // keep playing while "play my 2026" moves on by itself
    pool: [],
    player(ctx) {
      if (this.pool.length) return this.pool.shift();
      const el = new Audio();
      let node = null;
      try { node = ctx.createMediaElementSource(el); } catch (e) { /* plays without eq */ }
      return { el, node };
    },
    unlock() {
      const ctx = this.ensure();
      if (!ctx) return;
      const ps = [this.player(ctx), this.player(ctx), this.player(ctx)];
      for (const p of ps) {
        p.el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
        p.el.play().catch(() => {});
        if (p.node) this.pool.push(p);
      }
    },

    play(card) {
      const ctx = this.ensure();
      if (!ctx) return;
      this.stop();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0, t);
      bus.gain.linearRampToValueAtTime(1, t + 1.4);
      bus.connect(this.master);
      const v = { bus, nodes: [], timers: [], el: null, url: null };
      this.cur = v;

      const send = ctx.createGain();
      bus.connect(send); send.connect(this.verb);
      const generated = () => {
        if (this.cur !== v) return;
        send.gain.value = 0.65;
        this.generate(ctx, v, card.mood || hashMood(card.data.id), rng(hash(card.data.id)));
      };

      // candidate sources: an uploaded file, or audio/xyz (+ each common extension)
      let srcs = [];
      if (card.data.audioBlob) { v.url = URL.createObjectURL(card.data.audioBlob); srcs = [v.url]; }
      else if (card.data.audio) {
        // one path or a list of fallbacks, e.g. ["audio/aug", "https://…preview.m4a"]
        for (const a of [].concat(card.data.audio)) {
          srcs.push(...(hasExt(a) ? [a] : AUDIO_EXTS.map((e) => a + e)));
        }
      }
      if (!srcs.length) return generated();

      send.gain.value = 0.12;
      const { el, node } = this.player(ctx);
      v.node = node;
      el.loop = true;
      el.preload = 'auto';
      v.el = el;
      if (node) node.connect(bus);
      let i = 0;
      const start = +card.data.start || 0;
      // remote streams need CORS mode so the equalizer can read them
      const setSrc = (s) => {
        let remote = false;
        try { remote = /^https?:/.test(s) && new URL(s, location.href).origin !== location.origin; } catch (e) { /* */ }
        if (remote) el.crossOrigin = 'anonymous'; else el.removeAttribute('crossorigin');
        el.src = s;
      };
      el.onerror = () => {
        if (this.cur !== v) return;
        if (++i < srcs.length) { setSrc(srcs[i]); el.play().catch(() => {}); return; }
        v.el = null;
        generated(); // song file not there yet → fall back to the photo's own tune
      };
      const end = +card.data.end || 0;
      el.onloadedmetadata = () => { if (start && start < el.duration) el.currentTime = start; };
      // play only the start→end section, on a loop (skipped for clips shorter than `end`)
      if (end > start) {
        el.ontimeupdate = () => {
          if (el.duration > end && el.currentTime >= end) el.currentTime = start;
        };
      }
      setSrc(srcs[0]);
      el.play().catch(() => {});
    },

    // a slow ambient loop whose key, mode, tempo and colour come from the photo
    generate(ctx, v, mood, rnd) {
      const { h, s, l } = mood;
      const root = 45 + (Math.round((h / 360) * 12) % 12); // A2 … G#3
      const bright = l > 0.5, dark = l < 0.36;
      const third = bright ? 4 : 3;
      const scale = bright ? [0, 2, 4, 7, 9, 12, 14, 16] : dark ? [0, 3, 5, 7, 10, 12, 15, 17] : [0, 2, 3, 7, 9, 12, 14, 15];
      const bpm = 60 + s * 48;
      const beat = 60 / bpm;
      const now = ctx.currentTime;

      // pad
      const padF = ctx.createBiquadFilter();
      padF.type = 'lowpass'; padF.frequency.value = 380 + l * 1300; padF.Q.value = 0.6;
      const padG = ctx.createGain(); padG.gain.value = 0.045;
      padF.connect(padG); padG.connect(v.bus);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06 + s * 0.1;
      const lfoG = ctx.createGain(); lfoG.gain.value = 240;
      lfo.connect(lfoG); lfoG.connect(padF.frequency); lfo.start(now); v.nodes.push(lfo);
      [root, root + 7, root + 12 + third, root + 19].forEach((m, i) => {
        [-7, 7].forEach((det) => {
          const o = ctx.createOscillator();
          o.type = i < 2 ? 'sawtooth' : 'triangle';
          o.frequency.value = mtof(m);
          o.detune.value = det + (rnd() - 0.5) * 6;
          o.connect(padF); o.start(now); v.nodes.push(o);
        });
      });

      // air / texture
      const ns = ctx.createBufferSource(); ns.buffer = noise(ctx, 3); ns.loop = true;
      const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 500 + l * 2200; nf.Q.value = 0.5;
      const ng = ctx.createGain(); ng.gain.value = 0.05 + (1 - s) * 0.05;
      ns.connect(nf); nf.connect(ng); ng.connect(v.bus); ns.start(now); v.nodes.push(ns);

      // echo
      const dl = ctx.createDelay(3); dl.delayTime.value = beat * 0.75;
      const fb = ctx.createGain(); fb.gain.value = 0.38;
      const dlf = ctx.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2200;
      const dout = ctx.createGain(); dout.gain.value = 0.45;
      dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(dout); dout.connect(v.bus);
      const pluckBus = ctx.createGain();
      pluckBus.connect(v.bus); pluckBus.connect(dl);

      // melody
      const steps = 16;
      const pick = () => scale[Math.floor(rnd() * scale.length)];
      const pattern = Array.from({ length: steps }, (_, i) => (rnd() < (i % 4 === 0 ? 0.85 : 0.3 + s * 0.3) ? pick() : null));
      let next = now + 0.5, step = 0;
      const stepDur = beat / 2;
      const sched = () => {
        while (next < ctx.currentTime + 0.3) {
          const n = pattern[step % steps];
          if (n !== null) pluck(ctx, pluckBus, mtof(root + 12 + n + (rnd() < 0.12 ? 12 : 0)), next, 0.07 + rnd() * 0.04);
          if (step % 16 === 0) pluck(ctx, v.bus, mtof(root - 12), next, 0.12, 3.5);
          step++;
          if (step % 64 === 0) pattern[Math.floor(rnd() * steps)] = rnd() < 0.6 ? pick() : null;
          next += stepDur * (step % 2 ? 1 + 0.08 * s : 1 - 0.08 * s); // a little swing
        }
      };
      sched();
      v.timers.push(setInterval(sched, 70));
    },

    stop() {
      const v = this.cur;
      if (!v) return;
      this.cur = null;
      const t = this.ctx.currentTime;
      v.bus.gain.cancelScheduledValues(t);
      v.bus.gain.setValueAtTime(v.bus.gain.value, t);
      v.bus.gain.linearRampToValueAtTime(0, t + 0.5);
      v.timers.forEach(clearInterval);
      setTimeout(() => {
        v.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } });
        if (v.el) {
          v.el.onerror = v.el.onloadedmetadata = v.el.ontimeupdate = null;
          v.el.pause();
          if (v.node) { v.node.disconnect(); this.pool.push({ el: v.el, node: v.node }); }
        }
        if (v.url) URL.revokeObjectURL(v.url);
        v.bus.disconnect();
      }, 650);
    },

    setPaused(p) {
      if (!this.ctx) return;
      if (this.cur && this.cur.el) p ? this.cur.el.pause() : this.cur.el.play().catch(() => {});
      p ? this.ctx.suspend() : this.ctx.resume();
    },

    levels() {
      if (!this.analyser || !this.cur || paused) return null;
      this.analyser.getByteFrequencyData(this.freq);
      const f = this.freq;
      const avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += f[i]; return s / (b - a) / 255; };
      return [avg(1, 5), avg(5, 20), avg(20, 70)];
    },
  };

  function pluck(ctx, dest, f, t, vol, len = 1.5) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
  }

  /* ======================================================================
     cards
     ====================================================================== */
  function imgSrc(data) {
    if (data.imgBlob) return URL.createObjectURL(data.imgBlob);
    if (data.src) return data.src;
    const ph = Math.round(640 / (data.aspect || 1));
    return `https://picsum.photos/seed/${encodeURIComponent(data.seed || data.id)}/640/${ph}`;
  }

  // "images/jan" (no extension) → try the common photo extensions in turn
  const EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.JPG', '.JPEG', '.PNG', '.WEBP', '.gif'];
  const hasExt = (s) => /\.[a-z0-9]{2,5}$/i.test(s.split('?')[0]);
  const AUDIO_EXTS = ['.mp3', '.m4a', '.wav', '.aac', '.ogg', '.MP3', '.M4A', '.WAV'];

  function loadImage(c, retry = false, extIdx = 0) {
    let src = imgSrc(c.data);
    const guessing = !c.data.imgBlob && c.data.src && !hasExt(c.data.src);
    if (guessing) {
      if (extIdx >= EXTS.length) { c.mood = hashMood(c.data.id); c.el.classList.add('noimg'); return; }
      src = c.data.src + EXTS[extIdx];
    }
    let crossSite = false;
    try { crossSite = /^https?:/.test(src) && new URL(src, location.href).origin !== location.origin; } catch (e) { /* */ }
    if (crossSite && !retry) c.img.crossOrigin = 'anonymous';
    else c.img.removeAttribute('crossorigin');
    c.img.onload = () => {
      c.el.classList.remove('noimg');
      if (!c.data.aspect && c.img.naturalWidth) {
        c.data.aspect = clamp(c.img.naturalWidth / c.img.naturalHeight, 0.68, 1.5);
        save();
      }
      c.mood = analyze(c.img, c.data.id);
    };
    c.img.onerror = () => {
      if (guessing) return loadImage(c, false, extIdx + 1);
      if (crossSite && !retry) return loadImage(c, true); // try again without CORS
      c.mood = hashMood(c.data.id);
      c.el.classList.add('noimg');
    };
    c.img.src = src;
  }

  function setCaption(c, text) {
    c.data.caption = text;
    c.label.textContent = text;
    c.cap.textContent = text;
    c.img.alt = text;
  }

  function makeCard(data) {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML =
      `<div class="frame"><img alt="" draggable="false">` +
      `<div class="overlay"><span class="month"></span><span class="song"></span><span class="cap"></span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>` +
      `<button class="eject" type="button" aria-label="Put it back">${ICON.x}</button></div></div>` +
      `<div class="label"></div>` +
      `<div class="tools">` +
      `<button type="button" data-a="sound" title="Attach a sound" aria-label="Attach a sound">${ICON.note}</button>` +
      `<button type="button" data-a="edit" title="Rename" aria-label="Rename">${ICON.pen}</button>` +
      `<button type="button" data-a="remove" title="Remove" aria-label="Remove">${ICON.x}</button>` +
      `</div>`;
    const c = {
      data, el,
      frame: el.querySelector('.frame'),
      img: el.querySelector('img'),
      label: el.querySelector('.label'),
      cap: el.querySelector('.cap'),
      bars: [...el.querySelectorAll('.eq i')],
      x: 0, y: 0, w: 0, h: 0, r: data.rot || 0,
      vx: 0, vy: 0, vw: 0, vh: 0, vr: 0,
      flight: 1, mood: null, centered: false, dragging: false, overSlot: false, tilt: 0,
    };
    setCaption(c, data.caption || '');
    if (data.month) el.querySelector('.month').textContent = data.month;
    if (data.song) el.querySelector('.song').textContent = '♪ ' + data.song;
    const t = homeTarget(c);
    Object.assign(c, { x: t.x, y: t.y, w: t.w, h: t.h });
    loadImage(c);
    bindCard(c);
    board.appendChild(el);
    return c;
  }

  function bindCard(c) {
    let st = null;
    c.frame.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || c.editing || e.target.closest('.eject')) return;
      e.preventDefault();
      c.frame.setPointerCapture(e.pointerId);
      st = { sx: e.clientX, sy: e.clientY, ox: e.clientX - c.x, oy: e.clientY - c.y, lx: e.clientX, moved: false };
      Sound.ensure();
    });
    c.frame.addEventListener('pointermove', (e) => {
      if (!st) return;
      if (!st.moved) {
        if (Math.hypot(e.clientX - st.sx, e.clientY - st.sy) < 5) return;
        st.moved = true;
        startDrag(c);
        // when pulling the big centered card out, keep the grab point proportional
        if (c.centered) {
          const t = homeTarget(c);
          st.ox *= t.w / c.w; st.oy *= t.h / c.h;
        }
      }
      c.x = e.clientX - st.ox;
      c.y = e.clientY - st.oy;
      c.tilt = clamp((e.clientX - st.lx) * 0.6, -9, 9);
      st.lx = e.clientX;
      setOverSlot(c, overSlot(e.clientX, e.clientY));
    });
    const finish = (e, cancelled) => {
      if (!st) return;
      const s = st; st = null;
      if (s.moved) endDrag(c, e.clientX, e.clientY, cancelled);
      else if (!cancelled) (c.centered ? togglePause() : setCenter(c));
    };
    c.frame.addEventListener('pointerup', (e) => finish(e, false));
    c.frame.addEventListener('pointercancel', (e) => finish(e, true));

    c.el.querySelector('.eject').addEventListener('click', (e) => { e.stopPropagation(); eject(c); });
    c.el.querySelector('.tools').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.a === 'sound') { audioTarget = c; audioIn.value = ''; audioIn.click(); }
      if (b.dataset.a === 'edit') startEdit(c);
      if (b.dataset.a === 'remove') removeCard(c);
    });
  }

  function startDrag(c) {
    c.dragging = true;
    c.el.classList.add('dragging');
    updateZ();
  }

  function endDrag(c, px, py, cancelled) {
    c.dragging = false;
    c.tilt = 0;
    c.el.classList.remove('dragging');
    const dropOnSlot = !cancelled && overSlot(px, py);
    setOverSlot(c, false);
    if (dropOnSlot) {
      setCenter(c);
    } else if (!cancelled) {
      if (c.centered) eject(c, false);
      const f = toFrac(c.x, c.y);
      c.data.x = clamp(f.fx, 0.03, 0.97);
      c.data.y = clamp(f.fy, 0.05, 0.95);
      rebuildEdges();
      save();
    }
    updateZ();
  }

  function setOverSlot(c, on) {
    if (c.overSlot === on) return;
    c.overSlot = on;
    c.el.classList.toggle('over-slot', on);
    slotEl.classList.toggle('hot', on);
  }

  /* ---------- play my 2026: every photo in order, with its song ---------- */
  const TOUR_MS = 6000; // how long each photo stays in the centre
  const playBtn = $('#play-btn');
  let tour = null, tourMoving = false;

  function startTour() {
    if (!cards.length) return;
    if (center) eject(center);
    Sound.unlock();
    tour = { list: [...cards], i: -1, left: 0, last: performance.now(), timer: 0 };
    document.body.classList.add('touring');
    playBtn.textContent = '\u25A0 stop';
    tour.timer = setInterval(() => {
      const now = performance.now(), dt = now - tour.last;
      tour.last = now;
      if (paused) return;
      tour.left -= dt;
      if (tour.left <= 0) nextInTour();
    }, 100);
    nextInTour();
  }
  function nextInTour() {
    let c;
    do { c = tour.list[++tour.i]; } while (c && !cards.includes(c));
    if (!c) { stopTour(true); toast('hello, 2027 \uD83E\uDD42'); return; }
    tour.left = TOUR_MS;
    tourMoving = true;
    setCenter(c);
    tourMoving = false;
  }
  function stopTour(putBack) {
    if (!tour) return;
    clearInterval(tour.timer);
    tour = null;
    document.body.classList.remove('touring');
    playBtn.textContent = '\u25B6\uFE0E play my 2026';
    if (putBack && center) eject(center);
  }
  playBtn.addEventListener('click', () => { playBtn.blur(); tour ? stopTour(true) : startTour(); });

  function setCenter(c) {
    if (center === c) return;
    if (tour && !tourMoving) stopTour(false); // picking a photo yourself takes over
    if (center) eject(center);
    center = c;
    c.centered = true;
    c.flight = 1;
    c.el.classList.add('is-center');
    slotEl.classList.add('filled');
    paused = false;
    c.el.classList.remove('paused');
    Sound.play(c);
    updateZ();
  }

  function eject(c, fly = true) {
    if (!c.centered) return;
    if (tour && !tourMoving) stopTour(false);
    c.centered = false;
    c.el.classList.remove('is-center', 'paused');
    if (center === c) {
      center = null;
      Sound.stop();
      if (paused) { paused = false; Sound.setPaused(false); }
      slotEl.classList.remove('filled');
    }
    if (fly && !reduceMotion) c.flight = 0;
    updateZ();
  }

  function togglePause() {
    if (!center) return;
    paused = !paused;
    Sound.setPaused(paused);
    center.el.classList.toggle('paused', paused);
  }

  function updateZ() {
    for (const c of cards) {
      c.el.style.zIndex = c.dragging ? 40 : c.centered ? 30 : c.flight < 1 ? 25 : 10;
    }
  }

  /* ---------- editing / sounds / removing / adding ---------- */
  function startEdit(c) {
    if (c.editing) return;
    c.editing = true;
    const before = c.data.caption;
    const L = c.label;
    L.contentEditable = 'true';
    L.focus();
    const range = document.createRange();
    range.selectNodeContents(L);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    const done = (keep) => {
      L.removeEventListener('keydown', onKey);
      L.removeEventListener('blur', onBlur);
      L.contentEditable = 'false';
      c.editing = false;
      const text = L.textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
      setCaption(c, keep && text ? text : before);
      if (keep && text && text !== before) save();
    };
    const onKey = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); done(true); L.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); done(false); L.blur(); }
      e.stopPropagation();
    };
    const onBlur = () => done(true);
    L.addEventListener('keydown', onKey);
    L.addEventListener('blur', onBlur);
  }

  let audioTarget = null;
  audioIn.addEventListener('change', () => {
    const f = audioIn.files && audioIn.files[0];
    if (f && audioTarget) attachSound(audioTarget, f);
    audioTarget = null;
  });
  function attachSound(c, file) {
    c.data.audioBlob = file;
    save();
    toast(`“${c.data.caption || 'memory'}” has a sound now`);
    if (c.centered) Sound.play(c);
    else setCenter(c);
  }

  function removeCard(c) {
    const idx = cards.indexOf(c);
    if (idx < 0) return;
    eject(c, false);
    cards.splice(idx, 1);
    c.el.classList.add('leaving');
    setTimeout(() => c.el.remove(), 260);
    rebuildEdges();
    save();
    toast('memory removed', 'undo', () => {
      const back = makeCard(c.data);
      cards.splice(Math.min(idx, cards.length), 0, back);
      rebuildEdges();
      updateZ();
      save();
    });
  }

  function freeSpot() {
    const r = rng(Date.now());
    let best = null, bestD = -1;
    for (let i = 0; i < 60; i++) {
      const fx = 0.08 + r() * 0.84, fy = 0.12 + r() * 0.78;
      let d = Math.hypot((fx - 0.5) * 1.84, fy - 0.5) - 0.18;
      for (const c of cards) d = Math.min(d, Math.hypot((fx - c.data.x) * 1.84, fy - c.data.y));
      if (d > bestD) { bestD = d; best = { fx, fy }; }
    }
    return best;
  }

  function addImages(files, at) {
    const imgs = [...files].filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return false;
    const toSlot = at && overSlot(at.x, at.y);
    imgs.forEach((f, i) => {
      let pos;
      if (at && !toSlot) pos = toFrac(at.x + i * 26 * U, at.y + i * 18 * U);
      else pos = freeSpot();
      const data = {
        id: 'm' + Date.now().toString(36) + i + Math.floor(Math.random() * 1e4).toString(36),
        caption: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').toLowerCase().slice(0, 28),
        imgBlob: f,
        x: clamp(pos.fx, 0.04, 0.96),
        y: clamp(pos.fy, 0.06, 0.94),
        w: Math.round(125 + Math.random() * 60),
        rot: +(Math.random() * 10 - 5).toFixed(1),
      };
      const c = makeCard(data);
      if (at) { c.x = at.x; c.y = at.y; } // grow out from where it was dropped
      cards.push(c);
      if (toSlot && i === 0) setCenter(c);
    });
    rebuildEdges();
    updateZ();
    save();
    return true;
  }

  $('#add-btn').addEventListener('click', () => { fileIn.value = ''; fileIn.click(); });

  // share: native share sheet on phones, copy-link everywhere else
  $('#share-btn').addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    const payload = { title: document.title, text: 'my year, on a string — tap a memory to hear it', url };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share(payload); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('link copied — send it to someone');
    } catch (e) {
      prompt('copy this link', url);
    }
  });
  fileIn.addEventListener('change', () => fileIn.files && addImages(fileIn.files, null));

  // drag files in from the desktop
  addEventListener('dragover', (e) => {
    if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    slotEl.classList.toggle('hot', overSlot(e.clientX, e.clientY));
  });
  addEventListener('dragleave', (e) => { if (!e.relatedTarget) slotEl.classList.remove('hot'); });
  addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    slotEl.classList.remove('hot');
    Sound.ensure();
    const files = e.dataTransfer.files;
    const audio = [...files].find((f) => f.type.startsWith('audio/'));
    if (audio) {
      const hitEl = document.elementFromPoint(e.clientX, e.clientY);
      const hit = hitEl && cards.find((c) => c.el.contains(hitEl));
      const target = hit || center;
      if (target) attachSound(target, audio);
      else toast('drop a sound onto a memory');
    }
    addImages(files, { x: e.clientX, y: e.clientY });
  });

  /* ======================================================================
     strings
     ====================================================================== */
  function nodePos(id) {
    if (id === 'slot') return { x: W / 2, y: H / 2 };
    const c = cards.find((k) => k.data.id === id);
    return c ? { x: c.x, y: c.y } : null;
  }

  class Rope {
    constructor(a, b) {
      this.a = a; this.b = b;
      this.n = 18;
      this.phase = Math.random() * 6.28;
      const A = nodePos(a), B = nodePos(b);
      const D = Math.hypot(B.x - A.x, B.y - A.y);
      this.rest = (D * 1.03 + 12 * U) / (this.n - 1);
      this.p = [];
      for (let i = 0; i < this.n; i++) {
        const t = i / (this.n - 1);
        const x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t + Math.sin(t * Math.PI) * D * 0.08;
        this.p.push({ x, y, px: x, py: y });
      }
    }
    step(time) {
      const A = nodePos(this.a), B = nodePos(this.b);
      if (!A || !B) return;
      const P = this.p, n = this.n;
      const D = Math.hypot(B.x - A.x, B.y - A.y);
      const target = (D * 1.03 + 12 * U) / (n - 1);
      this.rest += (target - this.rest) * 0.05;
      const g = 0.16 * U;
      const wind = reduceMotion ? 0 : Math.sin(time * 0.0006 + this.phase) * 0.012 * U;
      for (let i = 1; i < n - 1; i++) {
        const p = P[i];
        const vx = (p.x - p.px) * 0.965, vy = (p.y - p.py) * 0.965;
        p.px = p.x; p.py = p.y;
        p.x += vx + wind; p.y += vy + g;
      }
      P[0].x = A.x; P[0].y = A.y; P[n - 1].x = B.x; P[n - 1].y = B.y;
      for (let k = 0; k < 10; k++) {
        for (let i = 0; i < n - 1; i++) {
          const a = P[i], b = P[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.0001;
          if (d <= this.rest) continue; // strings pull, they don't push
          const diff = ((d - this.rest) / d) * 0.5;
          const ox = dx * diff, oy = dy * diff;
          if (i > 0) { a.x += ox; a.y += oy; } else { b.x -= ox; b.y -= oy; }
          if (i + 1 < n - 1) { b.x -= ox; b.y -= oy; } else if (i > 0) { a.x += ox; a.y += oy; }
        }
      }
    }
    draw(ctx) {
      const P = this.p;
      ctx.beginPath();
      ctx.moveTo(P[0].x, P[0].y);
      for (let i = 1; i < P.length - 2; i++) {
        ctx.quadraticCurveTo(P[i].x, P[i].y, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2);
      }
      const l = P.length;
      ctx.quadraticCurveTo(P[l - 2].x, P[l - 2].y, P[l - 1].x, P[l - 1].y);
      ctx.stroke();
    }
  }

  // one string runs through the year in order; every fourth card also ties to the slot
  function rebuildEdges() {
    const want = new Map();
    const add = (a, b) => want.set([a, b].sort().join('|'), [a, b]);
    cards.forEach((c, i) => {
      if (cards[i + 1]) add(c.data.id, cards[i + 1].data.id);
      if (i % 4 === 0) add(c.data.id, 'slot');
    });
    for (const k of [...ropes.keys()]) if (!want.has(k)) ropes.delete(k);
    for (const [k, [a, b]] of want) if (!ropes.has(k)) ropes.set(k, new Rope(a, b));
  }

  /* ======================================================================
     frame loop
     ====================================================================== */
  function springCard(c) {
    const t = c.centered && !c.dragging ? centerTarget(c) : homeTarget(c);
    const k = 0.085, d = 0.74;
    if (!c.dragging) {
      c.vx = c.vx * d + (t.x - c.x) * k; c.x += c.vx;
      c.vy = c.vy * d + (t.y - c.y) * k; c.y += c.vy;
    } else { c.vx = c.vy = 0; }
    const tr = c.dragging ? c.tilt + t.r * 0.4 : t.r;
    c.vw = c.vw * d + (t.w - c.w) * k; c.w += c.vw;
    c.vh = c.vh * d + (t.h - c.h) * k; c.h += c.vh;
    c.vr = c.vr * d + (tr - c.r) * k; c.r += c.vr;
  }

  function renderCard(c) {
    if (c.flight < 1) {
      c.flight = Math.min(1, c.flight + 0.022);
      c.el.style.opacity = (1 - 0.62 * Math.sin(Math.PI * c.flight)).toFixed(3);
      if (c.flight === 1) { c.el.style.opacity = ''; updateZ(); }
    }
    const s = c.dragging ? 1.04 : 1;
    c.el.style.width = c.w.toFixed(1) + 'px';
    c.el.style.height = c.h.toFixed(1) + 'px';
    c.el.style.transform = `translate3d(${(c.x - c.w / 2).toFixed(1)}px,${(c.y - c.h / 2).toFixed(1)}px,0) rotate(${c.r.toFixed(2)}deg) scale(${s})`;
  }

  function renderEq(time) {
    if (!center) return;
    const lv = Sound.levels();
    center.bars.forEach((b, i) => {
      let v;
      if (lv) v = clamp(0.18 + lv[i] * 1.5 + Math.sin(time * 0.012 + i * 1.7) * 0.05, 0.15, 1);
      else v = [0.35, 0.75, 0.5][i];
      b.style.transform = `scaleY(${v.toFixed(3)})`;
    });
  }

  function tick(time) {
    for (const c of cards) { springCard(c); renderCard(c); }
    g2d.clearRect(0, 0, W, H);
    g2d.lineCap = 'round';
    const hot = new Set(cards.filter((c) => c.dragging || c.centered).map((c) => c.data.id));
    for (const r of ropes.values()) {
      r.step(time);
      const strong = hot.has(r.a) || hot.has(r.b);
      g2d.strokeStyle = strong ? 'rgba(194, 52, 122, 0.9)' : 'rgba(217, 98, 159, 0.65)';
      g2d.lineWidth = (strong ? 1.6 : 1.15) * Math.max(U, 0.75);
      r.draw(g2d);
    }
    renderEq(time);
    requestAnimationFrame(tick);
  }

  /* ======================================================================
     misc ui
     ====================================================================== */
  let toastTimer = 0;
  function toast(msg, action, fn) {
    toastEl.textContent = msg;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = action;
      b.onclick = () => { fn(); toastEl.classList.remove('on'); };
      toastEl.appendChild(b);
    }
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), action ? 5000 : 2400);
  }

  // the little "YOU" tag that follows the cursor
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { youEl.classList.remove('on'); return; }
    youEl.classList.add('on');
    youEl.style.transform = `translate3d(${e.clientX + 12}px, ${e.clientY + 16}px, 0)`;
  }, { passive: true });
  document.addEventListener('mouseleave', () => youEl.classList.remove('on'));

  addEventListener('keydown', (e) => {
    if (e.target.isContentEditable) return;
    if (e.key === 'Escape' && center) eject(center);
    if (e.key === ' ' && center) { e.preventDefault(); togglePause(); }
  });

  addEventListener('resize', measure);

  /* ======================================================================
     boot
     ====================================================================== */
  async function init() {
    measure();
    const stored = await DB.get('board');
    const list = stored && stored.sig === CONFIG_SIG && Array.isArray(stored.cards)
      ? stored.cards
      : (window.MEMORIES || []).map((m) => ({ ...m }));
    cards = list.map(makeCard);
    rebuildEdges();
    updateZ();
    requestAnimationFrame(tick);
  }
  init();
})();
