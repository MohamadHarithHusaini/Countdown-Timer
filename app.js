/* Countdown Timer — plain HTML/JS, no build step.
   Inspired by JCode-gh/stream-countdown-timer (MIT).
   Settings (including uploaded images) are saved in this browser (IndexedDB).
   Use Export / Import to move a design to another computer. */

'use strict';

// ---------------------------------------------------------------- defaults
// Starting values only — every one of these can be changed on the setup page.
const DEFAULTS = {
  duration: { h: 0, m: 5, s: 0 },
  bg:    { image: null, fit: 'cover', fill: '#000000', dim: 0 },
  timer: { x: 50, y: 50, size: 16, color: '#ffffff', font: 'Arial, sans-serif', bold: true },
  title: { show: true, text: 'Title text', x: 50, y: 25, size: 4, color: '#ffffff', font: 'Arial, sans-serif', bold: true },
  sub:   { show: true, text: 'Sub-message', x: 50, y: 72, size: 2.2, color: '#ffffff', font: 'Arial, sans-serif', bold: false },
  logo:  { show: true, image: null, x: 10, y: 12, size: 12 },
  progress: { show: true, style: 'bar', x: 50, y: 88, size: 60, thickness: 8,
              color: '#ffffff', track: '#ffffff', trackOpacity: 25 },
  end: { text: "Time's up", x: 50, y: 50, size: 10, color: '#ffffff', font: 'Arial, sans-serif', bold: true,
         image: null, showTexts: false, keepLogo: true, sound: true }
};

const FONTS = [
  ['Arial, sans-serif', 'Arial'],
  ['"Segoe UI", sans-serif', 'Segoe UI'],
  ['Calibri, sans-serif', 'Calibri'],
  ['Verdana, sans-serif', 'Verdana'],
  ['Tahoma, sans-serif', 'Tahoma'],
  ['"Trebuchet MS", sans-serif', 'Trebuchet MS'],
  ['Impact, sans-serif', 'Impact'],
  ['Georgia, serif', 'Georgia'],
  ['"Times New Roman", serif', 'Times New Roman'],
  ['"Courier New", monospace', 'Courier New'],
];

// ---------------------------------------------------------------- panel schema
const textStyle = (withText) => [
  ...(withText ? [{ k: 'text', type: 'textarea', label: 'Text' }] : []),
  { k: 'font', type: 'select', label: 'Font', options: FONTS },
  { row: [
    { k: 'color', type: 'color', label: 'Colour' },
    { k: 'bold', type: 'check', label: 'Bold' } ] },
  { k: 'size', type: 'range', label: 'Size', min: 0.5, max: 40, step: 0.1 },
];
const position = [
  { k: 'x', type: 'range', label: 'Left ↔ Right (%)', min: 0, max: 100, step: 0.5 },
  { k: 'y', type: 'range', label: 'Top ↕ Bottom (%)', min: 0, max: 100, step: 0.5 },
];

const SECTIONS = [
  { key: 'bg', title: 'Background', open: true, fields: [
    { k: 'image', type: 'image', label: 'Background image' },
    { k: 'fit', type: 'select', label: 'Image fit', options: [
      ['cover', 'Fill screen (may crop edges)'], ['contain', 'Show whole image'], ['stretch', 'Stretch to screen'] ] },
    { k: 'fill', type: 'color', label: 'Colour behind / around image' },
    { k: 'dim', type: 'range', label: 'Darken image (%)', min: 0, max: 90, step: 1 },
  ]},
  { key: 'timer', title: 'Timer digits', fields: [...textStyle(false), ...position] },
  { key: 'title', title: 'Title', toggle: true, fields: [...textStyle(true), ...position] },
  { key: 'sub', title: 'Sub-message', toggle: true, fields: [...textStyle(true), ...position] },
  { key: 'logo', title: 'Logo', toggle: true, fields: [
    { k: 'image', type: 'image', label: 'Logo image (PNG with transparent background works best)' },
    { k: 'size', type: 'range', label: 'Width (% of screen)', min: 2, max: 80, step: 0.5 },
    ...position ] },
  { key: 'progress', title: 'Progress', toggle: true, fields: [
    { k: 'style', type: 'select', label: 'Style', options: [['bar', 'Bar'], ['ring', 'Ring']] },
    { k: 'size', type: 'range', label: 'Width / diameter (% of screen)', min: 2, max: 100, step: 0.5 },
    { k: 'thickness', type: 'range', label: 'Thickness', min: 1, max: 40, step: 1 },
    { row: [
      { k: 'color', type: 'color', label: 'Fill colour' },
      { k: 'track', type: 'color', label: 'Track colour' } ] },
    { k: 'trackOpacity', type: 'range', label: 'Track opacity (%)', min: 0, max: 100, step: 1 },
    ...position ] },
  { key: 'end', title: 'End screen (at 00:00)', fields: [
    ...textStyle(true), ...position,
    { k: 'image', type: 'image', label: 'End background image (optional — replaces background)' },
    { k: 'showTexts', type: 'check', label: 'Keep title & sub-message on end screen' },
    { k: 'keepLogo', type: 'check', label: 'Keep logo on end screen' },
    { k: 'sound', type: 'check', label: 'Play sound at 00:00' },
  ]},
];

// ---------------------------------------------------------------- storage (IndexedDB)
const DB_NAME = 'countdown-timer', STORE = 'kv', KEY = 'settings';
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function dbGet() {
  const db = await idb();
  return new Promise((res, rej) => {
    const r = db.transaction(STORE).objectStore(STORE).get(KEY);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function dbSet(v) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).put(v, KEY);
    t.oncomplete = res; t.onerror = () => rej(t.error);
  });
}

const clone = (o) => JSON.parse(JSON.stringify(o));
// Fill in any keys missing from a saved/imported design with defaults.
function merge(base, over) {
  const out = clone(base);
  if (!over || typeof over !== 'object') return out;
  for (const k of Object.keys(base)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = merge(base[k], over[k]);
    else if (over[k] !== undefined) out[k] = over[k];
  }
  return out;
}

let S = clone(DEFAULTS);
let saveTimer = null;
const saveState = document.getElementById('save-state');
function save() {
  clearTimeout(saveTimer);
  saveState.textContent = 'Saving…';
  saveTimer = setTimeout(async () => {
    try { await dbSet(S); saveState.textContent = 'Saved in this browser'; }
    catch (e) { saveState.textContent = 'Could not save: ' + e.message; }
  }, 300);
}

// ---------------------------------------------------------------- stage rendering
function buildStage(stage) {
  stage.innerHTML = `
    <div class="bg"></div><div class="dim"></div>
    <img class="el logo" data-el="logo" alt="" draggable="false">
    <div class="el txt" data-el="title"></div>
    <div class="el txt" data-el="sub"></div>
    <div class="el timer" data-el="timer"></div>
    <div class="el progress" data-el="progress">
      <div class="bar"><div class="fill"></div></div>
      <svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50"/><circle class="arc" cx="50" cy="50"/></svg>
    </div>
    <div class="el txt endmsg" data-el="end"></div>`;
}

function fmt(sec) {
  sec = Math.max(0, sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

function setIf(obj, prop, val) { if (obj[prop] !== val) obj[prop] = val; }

function place(el, c) {
  setIf(el.style, 'left', c.x + '%');
  setIf(el.style, 'top', c.y + '%');
}
function styleText(el, c) {
  setIf(el.style, 'fontSize', c.size + 'cqw');
  setIf(el.style, 'color', c.color);
  setIf(el.style, 'fontFamily', c.font);
  setIf(el.style, 'fontWeight', c.bold ? '700' : '400');
}
function show(el, on) { setIf(el.style, 'display', on ? '' : 'none'); }

function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// st = { remaining (s), total (s), ended (bool) }
function render(stage, st) {
  const q = (s) => stage.querySelector(s);
  const ended = st.ended;

  // background
  const bg = q('.bg');
  const img = ended && S.end.image ? S.end.image : S.bg.image;
  if (bg._img !== img) { bg._img = img; bg.style.backgroundImage = img ? `url("${img}")` : 'none'; }
  setIf(bg.style, 'backgroundColor', S.bg.fill);
  setIf(bg.style, 'backgroundSize', S.bg.fit === 'stretch' ? '100% 100%' : S.bg.fit);
  setIf(q('.dim').style, 'opacity', String(S.bg.dim / 100));

  // logo
  const logo = q('[data-el=logo]');
  if (logo._img !== S.logo.image) { logo._img = S.logo.image; if (S.logo.image) logo.src = S.logo.image; else logo.removeAttribute('src'); }
  show(logo, S.logo.show && !!S.logo.image && (!ended || S.end.keepLogo));
  place(logo, S.logo);
  setIf(logo.style, 'width', S.logo.size + 'cqw');

  // title + sub
  for (const key of ['title', 'sub']) {
    const el = q(`[data-el=${key}]`), c = S[key];
    show(el, c.show && c.text.trim() !== '' && (!ended || S.end.showTexts));
    setIf(el, 'textContent', c.text);
    place(el, c); styleText(el, c);
  }

  // timer
  const t = q('[data-el=timer]');
  show(t, !ended);
  setIf(t, 'textContent', fmt(st.remaining));
  place(t, S.timer); styleText(t, S.timer);

  // progress
  const p = q('[data-el=progress]'), P = S.progress;
  const frac = st.total > 0 ? Math.max(0, Math.min(1, st.remaining / st.total)) : 0;
  show(p, P.show && !ended);
  place(p, P);
  setIf(p.style, 'width', P.size + 'cqw');
  const track = hexToRgba(P.track, P.trackOpacity / 100);
  const bar = q('.bar'), svg = q('svg');
  show(bar, P.style === 'bar'); show(svg, P.style === 'ring');
  if (P.style === 'bar') {
    setIf(bar.style, 'height', (P.thickness / 10) + 'cqw');
    setIf(bar.style, 'borderRadius', (P.thickness / 20) + 'cqw');
    setIf(bar.style, 'background', track);
    const fill = q('.fill');
    setIf(fill.style, 'width', (frac * 100) + '%');
    setIf(fill.style, 'background', P.color);
  } else {
    const sw = P.thickness / 2, r = 50 - sw / 2, C = 2 * Math.PI * r;
    for (const c of svg.querySelectorAll('circle')) { c.setAttribute('r', r); c.setAttribute('stroke-width', sw); }
    const tr = q('.track'), arc = q('.arc');
    tr.setAttribute('stroke', track);
    arc.setAttribute('stroke', P.color);
    arc.setAttribute('stroke-dasharray', C);
    arc.setAttribute('stroke-dashoffset', C * (1 - frac));
  }

  // end message
  const e = q('[data-el=end]');
  show(e, ended && S.end.text.trim() !== '');
  setIf(e, 'textContent', S.end.text);
  place(e, S.end); styleText(e, S.end);
}

// ---------------------------------------------------------------- setup panel
const panel = document.getElementById('panel');
const inputs = {}; // "section.key" -> { el, out }

function fieldHTML(sec, f) {
  const id = `f-${sec}-${f.k}`;
  if (f.type === 'check')
    return `<label class="row"><input type="checkbox" id="${id}" data-p="${sec}.${f.k}"> ${f.label}</label>`;
  let ctl;
  switch (f.type) {
    case 'textarea': ctl = `<textarea id="${id}" data-p="${sec}.${f.k}" rows="2"></textarea>`; break;
    case 'select': ctl = `<select id="${id}" data-p="${sec}.${f.k}">${f.options.map(([v, l]) => `<option value='${v}'>${l}</option>`).join('')}</select>`; break;
    case 'color': ctl = `<input type="color" id="${id}" data-p="${sec}.${f.k}">`; break;
    case 'range': ctl = `<div class="row"><input type="range" id="${id}" data-p="${sec}.${f.k}" min="${f.min}" max="${f.max}" step="${f.step}"><output></output></div>`; break;
    case 'image': ctl = `<div class="imgfield" data-img="${sec}.${f.k}">
        <div class="thumb"></div>
        <label class="btn">Choose image…<input type="file" accept="image/*" hidden></label>
        <button type="button" class="rm">Remove</button></div>`; break;
  }
  return `<div class="field"><label for="${id}">${f.label}</label>${ctl}</div>`;
}

function buildPanel() {
  panel.innerHTML = SECTIONS.map((s) => `
    <details class="sec" ${s.open ? 'open' : ''}>
      <summary>${s.title}${s.toggle ? `<span class="sw"><input type="checkbox" data-p="${s.key}.show" aria-label="Show ${s.title}"> Show</span>` : ''}</summary>
      <div class="sec-body">${s.fields.map((f) => f.row
        ? `<div class="two">${f.row.map((g) => fieldHTML(s.key, g)).join('')}</div>`
        : fieldHTML(s.key, f)).join('')}</div>
    </details>`).join('');

  // stop the "Show" checkbox from toggling the section open/closed
  panel.querySelectorAll('summary .sw').forEach((sw) => sw.addEventListener('click', (e) => e.stopPropagation()));

  panel.querySelectorAll('[data-p]').forEach((el) => {
    const path = el.dataset.p;
    const out = el.parentElement.querySelector('output');
    inputs[path] = { el, out };
    el.addEventListener('input', () => {
      const [sec, k] = path.split('.');
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.type === 'range') v = parseFloat(v);
      S[sec][k] = v;
      if (out) out.textContent = v;
      // switching bar <-> ring: swap to a sensible starting size if the old one is still the other style's default
      if (path === 'progress.style') {
        const P = S.progress;
        if (v === 'ring' && P.size === 60 && P.y === 88) { P.size = 30; P.y = 50; }
        else if (v === 'bar' && P.size === 30 && P.y === 50) { P.size = 60; P.y = 88; }
        syncPanel();
      }
      refreshPreview(); save();
    });
  });

  panel.querySelectorAll('[data-img]').forEach((box) => {
    const [sec, k] = box.dataset.img.split('.');
    const file = box.querySelector('input[type=file]');
    file.addEventListener('change', () => {
      const f = file.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { S[sec][k] = r.result; syncPanel(); refreshPreview(); save(); };
      r.readAsDataURL(f);
      file.value = '';
    });
    box.querySelector('.rm').addEventListener('click', () => { S[sec][k] = null; syncPanel(); refreshPreview(); save(); });
  });
}

function syncPanel() {
  for (const [path, { el, out }] of Object.entries(inputs)) {
    const [sec, k] = path.split('.');
    const v = S[sec][k];
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
    if (out) out.textContent = v;
  }
  panel.querySelectorAll('[data-img]').forEach((box) => {
    const [sec, k] = box.dataset.img.split('.');
    const v = S[sec][k];
    box.querySelector('.thumb').style.backgroundImage = v ? `url("${v}")` : 'none';
    box.querySelector('.rm').style.display = v ? '' : 'none';
  });
  durH.value = S.duration.h; durM.value = S.duration.m; durS.value = S.duration.s;
}

// ---------------------------------------------------------------- duration
const durH = document.getElementById('dur-h'), durM = document.getElementById('dur-m'), durS = document.getElementById('dur-s');
const clampInt = (v, max) => Math.max(0, Math.min(max, parseInt(v, 10) || 0));
for (const [el, k, max] of [[durH, 'h', 23], [durM, 'm', 59], [durS, 's', 59]]) {
  el.addEventListener('input', () => { S.duration[k] = clampInt(el.value, max); refreshPreview(); save(); });
  el.addEventListener('change', () => { el.value = S.duration[k]; });
}
const totalSeconds = () => S.duration.h * 3600 + S.duration.m * 60 + S.duration.s;

// ---------------------------------------------------------------- preview
const preview = document.getElementById('preview');
let previewMode = 'run';
function refreshPreview() {
  const total = totalSeconds();
  render(preview, previewMode === 'end'
    ? { remaining: 0, total, ended: true }
    : { remaining: Math.round(total * 0.6), total, ended: false });
}
document.querySelectorAll('[data-pv]').forEach((b) => b.addEventListener('click', () => {
  previewMode = b.dataset.pv;
  document.querySelectorAll('[data-pv]').forEach((x) => x.classList.toggle('on', x === b));
  refreshPreview();
}));

// drag items around the preview
preview.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.el'); if (!el) return;
  const key = el.dataset.el; e.preventDefault();
  el.setPointerCapture(e.pointerId); el.classList.add('dragging');
  const rect = preview.getBoundingClientRect();
  const start = { x: S[key].x, y: S[key].y, px: e.clientX, py: e.clientY };
  const move = (ev) => {
    const r1 = (v) => Math.round(Math.max(0, Math.min(100, v)) * 2) / 2;
    S[key].x = r1(start.x + (ev.clientX - start.px) / rect.width * 100);
    S[key].y = r1(start.y + (ev.clientY - start.py) / rect.height * 100);
    for (const k of ['x', 'y']) {
      const i = inputs[`${key}.${k}`]; if (i) { i.el.value = S[key][k]; if (i.out) i.out.textContent = S[key][k]; }
    }
    refreshPreview();
  };
  const up = () => { el.classList.remove('dragging'); el.removeEventListener('pointermove', move); save(); };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up, { once: true });
  el.addEventListener('pointercancel', up, { once: true });
});

// ---------------------------------------------------------------- export / import / reset
document.getElementById('btn-export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'countdown-design.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
document.getElementById('file-import').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { S = merge(DEFAULTS, JSON.parse(await f.text())); syncPanel(); refreshPreview(); save(); }
  catch { alert('That file is not a valid countdown design.'); }
  e.target.value = '';
});
document.getElementById('btn-reset').addEventListener('click', () => {
  if (!confirm('Reset all design settings to default? Your images will be removed.')) return;
  S = clone(DEFAULTS); syncPanel(); refreshPreview(); save();
});

// ---------------------------------------------------------------- live countdown
const setupEl = document.getElementById('setup'), displayEl = document.getElementById('display');
const live = document.getElementById('live'), controls = document.getElementById('controls');
const btnPause = document.getElementById('c-pause');
let run = null; // { total, endAt, pausedLeft, ended, raf }
let wakeLock = null;

function leftMs() { return run.pausedLeft != null ? run.pausedLeft : Math.max(0, run.endAt - Date.now()); }

function tick() {
  const ms = leftMs();
  const remaining = Math.ceil(ms / 1000);
  if (ms <= 0 && !run.ended) { run.ended = true; if (S.end.sound) beep(); }
  render(live, { remaining, total: run.total, ended: run.ended });
  run.raf = requestAnimationFrame(tick);
}

function startRun() {
  const total = totalSeconds();
  if (total <= 0) { alert('Set a duration longer than 0 seconds.'); return; }
  run = { total, endAt: Date.now() + total * 1000, pausedLeft: null, ended: false, raf: 0 };
  btnPause.textContent = 'Pause';
  cancelAnimationFrame(run.raf); tick();
}

async function openDisplay() {
  setupEl.hidden = true; displayEl.hidden = false;
  buildStage(live);
  startRun();
  try { await document.documentElement.requestFullscreen(); } catch {}
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
  showControls();
}

function closeDisplay() {
  if (run) cancelAnimationFrame(run.raf);
  run = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  try { wakeLock?.release(); } catch {} wakeLock = null;
  displayEl.hidden = true; setupEl.hidden = false;
  refreshPreview();
}

function togglePause() {
  if (!run || run.ended) return;
  if (run.pausedLeft == null) { run.pausedLeft = leftMs(); btnPause.textContent = 'Resume'; }
  else { run.endAt = Date.now() + run.pausedLeft; run.pausedLeft = null; btnPause.textContent = 'Pause'; }
}
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen().catch(() => {});
}

document.getElementById('btn-start').addEventListener('click', openDisplay);
btnPause.addEventListener('click', togglePause);
document.getElementById('c-reset').addEventListener('click', startRun);
document.getElementById('c-full').addEventListener('click', toggleFull);
document.getElementById('c-exit').addEventListener('click', closeDisplay);

document.addEventListener('keydown', (e) => {
  if (displayEl.hidden) return;
  if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  else if (e.key === 'r' || e.key === 'R') startRun();
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'Escape' && !document.fullscreenElement) closeDisplay();
});

// controls + cursor hide after 2.5s without mouse movement
let hideT = null;
function showControls() {
  controls.classList.remove('hide'); displayEl.classList.remove('nocursor');
  clearTimeout(hideT);
  hideT = setTimeout(() => { controls.classList.add('hide'); displayEl.classList.add('nocursor'); }, 2500);
}
displayEl.addEventListener('mousemove', showControls);

// re-take the screen wake lock if the tab comes back into view
document.addEventListener('visibilitychange', async () => {
  if (run && document.visibilityState === 'visible') { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {} }
});

// ---------------------------------------------------------------- sound
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1046 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.32);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {}
}

// ---------------------------------------------------------------- init
(async function init() {
  buildStage(preview);
  buildPanel();
  try { const saved = await dbGet(); if (saved) S = merge(DEFAULTS, saved); } catch {}
  syncPanel();
  refreshPreview();
  saveState.textContent = '';
})();
