/* =========================================================================
   app.js — Photo Walk Bingo by Storitellah
   Main application: card generation, game mechanics, achievements,
   progress tracking, geolocation, workshop mode, settings.
   ========================================================================= */

(() => {
  'use strict';

  /* =====================================================================
     State
     ===================================================================== */
  let settings = null;   // user preferences
  let walk = null;       // active walk (card + progress)
  let clockTimer = null;
  let elapsedTimer = null;
  let audioCtx = null;
  let deferredInstallPrompt = null;
  const thumbUrls = new Map(); // photoId -> objectURL cache

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const ACHIEVEMENTS = [
    { id: 'first-photo', name: 'First Photo!', desc: 'You completed your first square.', icon: '\u{1F4F8}' },
    { id: 'first-row', name: 'Row Complete!', desc: 'A full line — that\u2019s bingo spirit.', icon: '\u{1F3AF}' },
    { id: 'four-corners', name: 'Four Corners!', desc: 'All four corners captured.', icon: '\u{1F9ED}' },
    { id: 'bingo', name: 'BINGO!', desc: 'A full row, column, or diagonal.', icon: '\u{1F389}' },
    { id: 'full-card', name: 'Full Card!', desc: 'Every single square. Legendary walk.', icon: '\u{1F3C6}' },
  ];

  /* =====================================================================
     Settings
     ===================================================================== */
  function loadSettings() {
    settings = Object.assign({}, APP_CONFIG.defaults, Storage.getSettings() || {});
  }

  function saveSettings() {
    Storage.setSettings(settings);
    applySettings();
  }

  function applySettings() {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = settings.colorMode === 'dark' || (settings.colorMode === 'auto' && prefersDark);
    root.dataset.mode = dark ? 'dark' : 'light';
    root.classList.toggle('large-text', !!settings.largeText);
    root.classList.toggle('high-contrast', !!settings.highContrast);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.toggle('no-anim', !settings.animations || reducedMotion);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#16141f' : '#f7f4ee';
  }

  /* =====================================================================
     Prompt pool & card generation
     ===================================================================== */
  function promptPool(themeKey) {
    const theme = THEMES[themeKey] || THEMES.classic;
    let pool;
    if (theme.include === '*') {
      pool = BASE_PROMPTS.slice();
    } else {
      const wanted = new Set(theme.include);
      pool = BASE_PROMPTS.filter((p) => wanted.has(p.title));
    }
    pool = pool.concat(theme.extra || []);
    pool = pool.concat(Storage.getCustomPrompts());
    return pool;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildSquares(prompts, size) {
    const needed = size * size;
    let picked = shuffle(prompts).slice(0, needed);
    // If the pool is too small (tiny custom template), repeat prompts.
    while (picked.length < needed) {
      picked = picked.concat(shuffle(prompts).slice(0, needed - picked.length));
    }
    // Free centre square on odd grids (classic bingo tradition).
    if (size % 2 === 1) {
      picked[Math.floor(needed / 2)] = {
        title: 'Photographer\u2019s Choice',
        description: 'Your free square — photograph anything that catches your eye.',
        example: 'Surprise us.',
      };
    }
    return picked.map((p, i) => ({
      idx: i,
      title: p.title,
      description: p.description || '',
      example: p.example || '',
      done: false,
      completedAt: null,
      photoId: null,
      note: '',
      location: null,
    }));
  }

  function newWalk(opts = {}) {
    const size = opts.size || settings.gridSize;
    const themeKey = opts.theme || settings.theme;
    const pool = opts.prompts || promptPool(themeKey);
    walk = {
      id: 'walk-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      size,
      theme: opts.templateName || (THEMES[themeKey] ? THEMES[themeKey].name : 'Custom'),
      startedAt: Date.now(),
      endedAt: null,
      squares: buildSquares(pool, size),
      achievements: [],
      startLocation: null,
    };
    if (settings.mapMode) captureLocation((loc) => { if (walk) { walk.startLocation = loc; persistWalk(); } });
    persistWalk();
    renderAll();
    announce('New ' + size + ' by ' + size + ' card generated. Theme: ' + walk.theme + '.');
  }

  function persistWalk() {
    if (walk) Storage.setCurrentWalk(walk);
  }

  /* =====================================================================
     Rendering
     ===================================================================== */
  function renderAll() {
    renderGrid();
    renderProgress();
    renderStreak();
  }

  function renderGrid() {
    const grid = $('#bingo-grid');
    grid.innerHTML = '';
    if (!walk) return;
    grid.style.setProperty('--n', walk.size);
    grid.setAttribute('aria-label', 'Bingo grid, ' + walk.size + ' by ' + walk.size + ', theme ' + walk.theme);
    walk.squares.forEach((sq) => {
      const cell = document.createElement('div');
      cell.className = 'cell' + (sq.done ? ' done' : '');
      cell.setAttribute('role', 'gridcell');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell-toggle';
      btn.dataset.idx = sq.idx;
      btn.setAttribute('aria-pressed', String(sq.done));
      btn.setAttribute('aria-label', sq.title + (sq.done ? ', completed. Tap to undo.' : ', not completed. Tap to mark complete.'));

      const title = document.createElement('span');
      title.className = 'cell-title';
      title.textContent = sq.title;
      btn.appendChild(title);

      const check = document.createElement('span');
      check.className = 'cell-check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = '\u2713';
      btn.appendChild(check);

      if (sq.photoId) {
        const img = document.createElement('img');
        img.className = 'cell-photo';
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        loadThumb(sq.photoId, img);
        btn.insertBefore(img, title);
        cell.classList.add('has-photo');
      }

      const info = document.createElement('button');
      info.type = 'button';
      info.className = 'cell-info';
      info.dataset.idx = sq.idx;
      info.setAttribute('aria-label', 'Details and photo options for ' + sq.title);
      info.textContent = '\u22EF';

      cell.appendChild(btn);
      cell.appendChild(info);
      grid.appendChild(cell);
    });
  }

  async function loadThumb(photoId, imgEl) {
    try {
      if (thumbUrls.has(photoId)) { imgEl.src = thumbUrls.get(photoId); return; }
      const blob = await Storage.getPhoto(photoId);
      if (blob) {
        const url = URL.createObjectURL(blob);
        thumbUrls.set(photoId, url);
        imgEl.src = url;
      }
    } catch (err) {
      console.warn('Could not load photo', err);
    }
  }

  function renderProgress() {
    const walkUI = $('#walk-ui');
    const emptyUI = $('#empty-ui');
    if (!walk) {
      walkUI.hidden = true;
      emptyUI.hidden = false;
      renderSavedWalks();
      return;
    }
    walkUI.hidden = false;
    emptyUI.hidden = true;

    const total = walk.squares.length;
    const done = walk.squares.filter((s) => s.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const photos = walk.squares.filter((s) => s.photoId).length;

    $('#stat-done').textContent = done + '/' + total;
    $('#stat-pct').textContent = pct + '%';
    $('#stat-photos').textContent = String(photos);
    $('#walk-theme-label').textContent = walk.theme;

    const bar = $('#progress-bar');
    bar.style.width = pct + '%';
    const barWrap = $('#progress-track');
    barWrap.setAttribute('aria-valuenow', String(pct));

    $('#stat-start').textContent = fmtTime(walk.startedAt);
    $('#stat-end').textContent = walk.endedAt ? fmtTime(walk.endedAt) : '\u2014';
    renderElapsed();
    renderRoute();
  }

  function renderElapsed() {
    if (!walk) return;
    const end = walk.endedAt || Date.now();
    const ms = Math.max(0, end - walk.startedAt);
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    $('#stat-elapsed').textContent =
      (h > 0 ? h + 'h ' : '') + String(m).padStart(2, '0') + 'm ' + String(s).padStart(2, '0') + 's';
  }

  function renderStreak() {
    const stats = Storage.getStats();
    $('#stat-streak').textContent = stats.streak + (stats.streak === 1 ? ' day' : ' days');
  }

  function renderSavedWalks() {
    const list = $('#saved-walks');
    const saved = Storage.getSavedWalks();
    list.innerHTML = '';
    $('#saved-walks-wrap').hidden = saved.length === 0;
    saved.forEach((w) => {
      const done = w.squares.filter((s) => s.done).length;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'saved-walk-btn';
      btn.innerHTML = '<strong>' + escapeHtml(w.theme) + '</strong> \u00B7 ' + w.size + '\u00D7' + w.size +
        ' \u00B7 ' + done + '/' + w.squares.length + ' done<br><small>' + fmtDateTime(w.startedAt) + '</small>';
      btn.addEventListener('click', () => resumeWalk(w.id));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'saved-walk-del';
      del.setAttribute('aria-label', 'Delete saved walk from ' + fmtDateTime(w.startedAt));
      del.textContent = '\u2715';
      del.addEventListener('click', () => deleteSavedWalk(w.id));
      li.appendChild(btn);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  /* =====================================================================
     Game mechanics
     ===================================================================== */
  function toggleSquare(idx) {
    const sq = walk.squares[idx];
    sq.done = !sq.done;
    sq.completedAt = sq.done ? Date.now() : null;
    if (sq.done) {
      playSound('pop');
      if (settings.mapMode && !sq.location) {
        captureLocation((loc) => { sq.location = loc; persistWalk(); renderRoute(); });
      }
    } else {
      playSound('undo');
    }
    checkAchievements();
    if (walk.squares.every((s) => s.done)) {
      if (!walk.endedAt) {
        walk.endedAt = Date.now();
        bumpStreak();
      }
    } else {
      walk.endedAt = null;
    }
    persistWalk();
    renderAll();
  }

  function lines(size) {
    const out = [];
    for (let r = 0; r < size; r++) out.push(Array.from({ length: size }, (_, c) => r * size + c));
    for (let c = 0; c < size; c++) out.push(Array.from({ length: size }, (_, r) => r * size + c));
    out.push(Array.from({ length: size }, (_, i) => i * size + i));
    out.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
    return out;
  }

  function checkAchievements() {
    const size = walk.size;
    const doneSet = new Set(walk.squares.filter((s) => s.done).map((s) => s.idx));
    const earned = new Set(walk.achievements);
    const newly = [];

    const award = (id) => { if (!earned.has(id)) { earned.add(id); newly.push(id); } };

    if (doneSet.size >= 1) award('first-photo');

    const allLines = lines(size);
    const rows = allLines.slice(0, size);
    if (rows.some((line) => line.every((i) => doneSet.has(i)))) award('first-row');

    const corners = [0, size - 1, size * (size - 1), size * size - 1];
    if (corners.every((i) => doneSet.has(i))) award('four-corners');

    if (allLines.some((line) => line.every((i) => doneSet.has(i)))) award('bingo');

    if (doneSet.size === size * size) award('full-card');

    walk.achievements = Array.from(earned);
    newly.forEach((id, k) => setTimeout(() => celebrate(id), k * 700));
  }

  function celebrate(id) {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return;
    playSound(id === 'full-card' || id === 'bingo' ? 'fanfare' : 'chime');
    const toast = $('#achievement-toast');
    $('#achievement-icon').textContent = a.icon;
    $('#achievement-name').textContent = a.name;
    $('#achievement-desc').textContent = a.desc;
    toast.hidden = false;
    toast.classList.remove('show');
    void toast.offsetWidth; // restart animation
    toast.classList.add('show');
    announce('Achievement unlocked: ' + a.name + '. ' + a.desc);
    if (settings.animations) sprinkleConfetti(id === 'bingo' || id === 'full-card' ? 40 : 14);
    clearTimeout(celebrate._t);
    celebrate._t = setTimeout(() => { toast.classList.remove('show'); toast.hidden = true; }, 3200);
  }

  function sprinkleConfetti(count) {
    const layer = $('#confetti-layer');
    const colors = ['#ff6b4a', '#ffc94a', '#4ac2ff', '#7bd88f', '#c98bff'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'confetti';
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.4 + 's';
      p.style.animationDuration = 1.4 + Math.random() * 1.2 + 's';
      p.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
      layer.appendChild(p);
      setTimeout(() => p.remove(), 3000);
    }
  }

  function bumpStreak() {
    const stats = Storage.getStats();
    const today = new Date().toDateString();
    if (stats.lastWalkDay !== today) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      stats.streak = stats.lastWalkDay === yesterday ? stats.streak + 1 : 1;
      stats.lastWalkDay = today;
    }
    stats.walksCompleted += 1;
    Storage.setStats(stats);
  }

  function resetCard() {
    if (!walk) return;
    if (!confirm('Reset all progress on this card? Photos attached to squares will be removed.')) return;
    const photoIds = walk.squares.filter((s) => s.photoId).map((s) => s.photoId);
    Storage.deletePhotos(photoIds).catch(() => {});
    photoIds.forEach((id) => { if (thumbUrls.has(id)) { URL.revokeObjectURL(thumbUrls.get(id)); thumbUrls.delete(id); } });
    walk.squares.forEach((s) => { s.done = false; s.completedAt = null; s.photoId = null; s.note = ''; s.location = null; });
    walk.achievements = [];
    walk.startedAt = Date.now();
    walk.endedAt = null;
    persistWalk();
    renderAll();
    announce('Card reset.');
  }

  function saveWalkForLater() {
    if (!walk) return;
    const saved = Storage.getSavedWalks().filter((w) => w.id !== walk.id);
    saved.unshift(walk);
    Storage.setSavedWalks(saved.slice(0, 20));
    Storage.clearCurrentWalk();
    walk = null;
    renderAll();
    announce('Walk saved. You can continue it any time.');
  }

  function resumeWalk(id) {
    const saved = Storage.getSavedWalks();
    const found = saved.find((w) => w.id === id);
    if (!found) return;
    if (walk) saveWalkForLater();
    Storage.setSavedWalks(Storage.getSavedWalks().filter((w) => w.id !== id));
    walk = found;
    persistWalk();
    renderAll();
    announce('Walk resumed.');
  }

  function deleteSavedWalk(id) {
    if (!confirm('Delete this saved walk?')) return;
    const saved = Storage.getSavedWalks();
    const found = saved.find((w) => w.id === id);
    if (found) {
      Storage.deletePhotos(found.squares.filter((s) => s.photoId).map((s) => s.photoId)).catch(() => {});
    }
    Storage.setSavedWalks(saved.filter((w) => w.id !== id));
    renderSavedWalks();
  }

  /* =====================================================================
     Square detail sheet (photo attach, notes)
     ===================================================================== */
  let detailIdx = null;

  function openDetail(idx) {
    detailIdx = idx;
    const sq = walk.squares[idx];
    $('#detail-title').textContent = sq.title;
    $('#detail-desc').textContent = sq.description || '';
    $('#detail-desc').hidden = !sq.description;
    $('#detail-example').textContent = sq.example ? 'Example: ' + sq.example : '';
    $('#detail-example').hidden = !sq.example;
    $('#detail-note').value = sq.note || '';
    $('#detail-status').textContent = sq.done
      ? 'Completed ' + fmtDateTime(sq.completedAt)
      : 'Not completed yet';
    $('#detail-toggle').textContent = sq.done ? 'Mark as not done' : 'Mark as done';
    updateDetailPhoto(sq);
    openModal('#detail-modal');
  }

  function updateDetailPhoto(sq) {
    const img = $('#detail-photo');
    const hasPhoto = !!sq.photoId;
    img.hidden = !hasPhoto;
    if (hasPhoto) loadThumb(sq.photoId, img);
    else img.removeAttribute('src');
    $('#photo-take').textContent = hasPhoto ? 'Retake photo' : 'Take photo';
    $('#photo-upload').textContent = hasPhoto ? 'Replace from library' : 'Upload photo';
    $('#photo-remove').hidden = !hasPhoto;
  }

  async function attachPhoto(file) {
    if (detailIdx === null || !file) return;
    const sq = walk.squares[detailIdx];
    try {
      const blob = await downscalePhoto(file, 1600, 0.82);
      if (sq.photoId) {
        await Storage.deletePhoto(sq.photoId);
        if (thumbUrls.has(sq.photoId)) { URL.revokeObjectURL(thumbUrls.get(sq.photoId)); thumbUrls.delete(sq.photoId); }
      }
      const id = 'photo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await Storage.savePhoto(id, blob);
      sq.photoId = id;
      if (!sq.done) {
        sq.done = true;
        sq.completedAt = Date.now();
        checkAchievements();
      }
      if (settings.mapMode && !sq.location) {
        captureLocation((loc) => { sq.location = loc; persistWalk(); renderRoute(); });
      }
      persistWalk();
      renderAll();
      updateDetailPhoto(sq);
      $('#detail-status').textContent = 'Completed ' + fmtDateTime(sq.completedAt);
      $('#detail-toggle').textContent = 'Mark as not done';
      playSound('pop');
    } catch (err) {
      console.error('Photo attach failed', err);
      alert('Sorry, that photo could not be saved. It may be too large for your device\u2019s storage.');
    }
  }

  function downscalePhoto(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        width = Math.round(width * scale);
        height = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode failed')); };
      img.src = url;
    });
  }

  async function removePhoto() {
    if (detailIdx === null) return;
    const sq = walk.squares[detailIdx];
    if (!sq.photoId) return;
    await Storage.deletePhoto(sq.photoId).catch(() => {});
    if (thumbUrls.has(sq.photoId)) { URL.revokeObjectURL(thumbUrls.get(sq.photoId)); thumbUrls.delete(sq.photoId); }
    sq.photoId = null;
    persistWalk();
    renderAll();
    updateDetailPhoto(sq);
  }

  /* =====================================================================
     Clock, date & location
     ===================================================================== */
  function fmtTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function fmtDateTime(ts) {
    return new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  }

  function tickClock() {
    const now = new Date();
    $('#clock-date').textContent = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    $('#clock-time').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    $('#clock-tz').textContent = tz.replace(/_/g, ' ');
  }

  function cityFromTimezone() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const parts = tz.split('/');
    return parts.length > 1 ? parts[parts.length - 1].replace(/_/g, ' ') : '';
  }

  function captureLocation(cb) {
    if (!('geolocation' in navigator)) { cb(null); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => cb({ lat: +pos.coords.latitude.toFixed(6), lon: +pos.coords.longitude.toFixed(6), t: Date.now() }),
      () => cb(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }

  function requestLocationDisplay() {
    const el = $('#location-line');
    el.textContent = 'Finding your location\u2026';
    captureLocation((loc) => {
      if (!loc) {
        el.textContent = 'Location unavailable — using device time only. That\u2019s fine!';
        return;
      }
      const city = cityFromTimezone();
      el.textContent = '\u{1F4CD} ' + (city ? city + ' \u00B7 ' : '') + loc.lat + ', ' + loc.lon;
      $('#btn-location').hidden = true;
    });
  }

  /* =====================================================================
     Route / map mode
     ===================================================================== */
  function haversineKm(a, b) {
    const R = 6371;
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLon = ((b.lon - a.lon) * Math.PI) / 180;
    const s =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  function walkRoute() {
    if (!walk) return [];
    const pts = walk.squares
      .filter((s) => s.location)
      .map((s) => ({ ...s.location, title: s.title }))
      .sort((a, b) => a.t - b.t);
    if (walk.startLocation) pts.unshift({ ...walk.startLocation, title: 'Start' });
    return pts;
  }

  function renderRoute() {
    const wrap = $('#route-wrap');
    if (!settings.mapMode || !walk) { wrap.hidden = true; return; }
    const pts = walkRoute();
    wrap.hidden = false;
    $('#route-count').textContent = pts.length + (pts.length === 1 ? ' location' : ' locations');
    let dist = 0;
    for (let i = 1; i < pts.length; i++) dist += haversineKm(pts[i - 1], pts[i]);
    $('#route-dist').textContent = dist >= 0.05 ? '\u2248 ' + dist.toFixed(2) + ' km' : '\u2014';
    drawRoute(pts);
  }

  function drawRoute(pts) {
    const svg = $('#route-svg');
    svg.innerHTML = '';
    if (pts.length === 0) { svg.setAttribute('aria-label', 'No GPS markers recorded yet'); return; }
    svg.setAttribute('aria-label', 'Sketch of your walking route with ' + pts.length + ' GPS markers');
    const W = 300, H = 150, PAD = 16;
    const lats = pts.map((p) => p.lat);
    const lons = pts.map((p) => p.lon);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLon = Math.min(...lons), maxLon = Math.max(...lons);
    const spanLat = Math.max(maxLat - minLat, 1e-5);
    const spanLon = Math.max(maxLon - minLon, 1e-5);
    const x = (lon) => PAD + ((lon - minLon) / spanLon) * (W - PAD * 2);
    const y = (lat) => H - PAD - ((lat - minLat) / spanLat) * (H - PAD * 2);
    const NS = 'http://www.w3.org/2000/svg';
    if (pts.length > 1) {
      const path = document.createElementNS(NS, 'polyline');
      path.setAttribute('points', pts.map((p) => x(p.lon) + ',' + y(p.lat)).join(' '));
      path.setAttribute('class', 'route-line');
      svg.appendChild(path);
    }
    pts.forEach((p, i) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x(p.lon));
      c.setAttribute('cy', y(p.lat));
      c.setAttribute('r', i === 0 ? 6 : 4.5);
      c.setAttribute('class', i === 0 ? 'route-dot start' : 'route-dot');
      const t = document.createElementNS(NS, 'title');
      t.textContent = p.title + ' (' + p.lat + ', ' + p.lon + ')';
      c.appendChild(t);
      svg.appendChild(c);
    });
  }

  /* =====================================================================
     Workshop mode: templates & challenge codes
     ===================================================================== */
  function encodeChallenge(template) {
    const payload = JSON.stringify({
      v: 1,
      n: template.name,
      g: template.size,
      p: template.prompts.map((p) => [p.title, p.description || '', p.example || '']),
    });
    return btoa(unescape(encodeURIComponent(payload)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeChallenge(code) {
    try {
      let b64 = code.trim().replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const payload = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (payload.v !== 1 || !Array.isArray(payload.p)) return null;
      return {
        name: String(payload.n || 'Shared Challenge'),
        size: [3, 4, 5].includes(payload.g) ? payload.g : 5,
        prompts: payload.p.map((row) => ({ title: String(row[0]), description: String(row[1] || ''), example: String(row[2] || '') })),
      };
    } catch {
      return null;
    }
  }

  function renderTemplates() {
    const list = $('#template-list');
    const templates = Storage.getTemplates();
    list.innerHTML = '';
    $('#template-empty').hidden = templates.length > 0;
    templates.forEach((t, i) => {
      const li = document.createElement('li');
      li.className = 'template-item';
      const label = document.createElement('div');
      label.innerHTML = '<strong>' + escapeHtml(t.name) + '</strong><br><small>' +
        t.prompts.length + ' prompts \u00B7 ' + t.size + '\u00D7' + t.size + '</small>';
      const actions = document.createElement('div');
      actions.className = 'template-actions';
      const play = mkBtn('Start', () => {
        newWalk({ prompts: t.prompts, size: t.size, templateName: t.name });
        closeModal('#workshop-modal');
      });
      const share = mkBtn('Code', async () => {
        const code = encodeChallenge(t);
        const shareUrl = location.origin + location.pathname + '#challenge=' + code;
        try {
          if (navigator.share) {
            await navigator.share({ title: t.name + ' — Photo Walk Bingo', url: shareUrl });
          } else {
            await navigator.clipboard.writeText(shareUrl);
            alert('Challenge link copied to clipboard:\n\n' + shareUrl);
          }
        } catch {
          prompt('Copy this challenge link:', shareUrl);
        }
      });
      const print = mkBtn('Print', () => ExportKit.printSheets(t));
      const del = mkBtn('\u2715', () => {
        if (!confirm('Delete template \u201C' + t.name + '\u201D?')) return;
        const arr = Storage.getTemplates();
        arr.splice(i, 1);
        Storage.setTemplates(arr);
        renderTemplates();
      });
      del.classList.add('danger');
      del.setAttribute('aria-label', 'Delete template ' + t.name);
      actions.append(play, share, print, del);
      li.append(label, actions);
      list.appendChild(li);
    });
  }

  function mkBtn(label, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn small';
    b.textContent = label;
    b.addEventListener('click', fn);
    return b;
  }

  function saveTemplateFromForm() {
    const name = $('#tpl-name').value.trim() || 'Untitled Challenge';
    const size = parseInt($('#tpl-size').value, 10);
    const lines = $('#tpl-prompts').value.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      alert('Add at least one prompt (one per line). Use \u201CTitle | description | example\u201D to add details.');
      return;
    }
    const prompts = lines.map((line) => {
      const [title, description, example] = line.split('|').map((s) => (s || '').trim());
      return { title, description: description || '', example: example || '' };
    });
    const templates = Storage.getTemplates();
    templates.unshift({ name, size, prompts, createdAt: Date.now() });
    Storage.setTemplates(templates);
    $('#tpl-name').value = '';
    $('#tpl-prompts').value = '';
    renderTemplates();
    announce('Template saved: ' + name);
  }

  function startChallenge(t) {
    // Never lose an in-progress walk: stash it in saved walks first.
    if (walk && walk.squares.some((s) => s.done)) saveWalkForLater();
    newWalk({ prompts: t.prompts, size: t.size, templateName: t.name });
  }

  function importChallengeCode(raw) {
    let code = raw.trim();
    const hashIdx = code.indexOf('#challenge=');
    if (hashIdx !== -1) code = code.slice(hashIdx + '#challenge='.length);
    const t = decodeChallenge(code);
    if (!t) {
      alert('That code could not be read. Double-check it and try again.');
      return;
    }
    startChallenge(t);
    closeModal('#workshop-modal');
  }

  function checkUrlChallenge() {
    if (location.hash.startsWith('#challenge=')) {
      const t = decodeChallenge(location.hash.slice('#challenge='.length));
      history.replaceState(null, '', location.pathname + location.search);
      if (t && confirm('Start the shared challenge \u201C' + t.name + '\u201D (' + t.size + '\u00D7' + t.size + ')?')) {
        startChallenge(t);
        return true;
      }
    }
    return false;
  }

  /* =====================================================================
     Custom prompts management
     ===================================================================== */
  function renderCustomPrompts() {
    const list = $('#custom-prompt-list');
    const prompts = Storage.getCustomPrompts();
    list.innerHTML = '';
    $('#custom-prompt-empty').hidden = prompts.length > 0;
    prompts.forEach((p, i) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = p.title + (p.description ? ' — ' + p.description : '');
      const del = mkBtn('\u2715', () => {
        const arr = Storage.getCustomPrompts();
        arr.splice(i, 1);
        Storage.setCustomPrompts(arr);
        renderCustomPrompts();
      });
      del.classList.add('danger');
      del.setAttribute('aria-label', 'Delete prompt ' + p.title);
      li.append(span, del);
      list.appendChild(li);
    });
  }

  function addCustomPrompt() {
    const title = $('#new-prompt-title').value.trim();
    if (!title) return;
    const prompts = Storage.getCustomPrompts();
    prompts.push({
      title,
      description: $('#new-prompt-desc').value.trim(),
      example: $('#new-prompt-example').value.trim(),
    });
    Storage.setCustomPrompts(prompts);
    $('#new-prompt-title').value = '';
    $('#new-prompt-desc').value = '';
    $('#new-prompt-example').value = '';
    renderCustomPrompts();
    announce('Prompt added: ' + title);
  }

  /* =====================================================================
     Sound (tiny WebAudio blips — no audio files to download)
     ===================================================================== */
  function playSound(kind) {
    if (!settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const notes = {
        pop: [[660, 0, 0.08]],
        undo: [[330, 0, 0.08]],
        chime: [[523, 0, 0.12], [784, 0.1, 0.16]],
        fanfare: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1046, 0.33, 0.28]],
      }[kind] || [];
      notes.forEach(([freq, delay, dur]) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t0 = audioCtx.currentTime + delay;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      });
    } catch { /* sound is never essential */ }
  }

  /* =====================================================================
     Modals & a11y helpers
     ===================================================================== */
  let lastFocused = null;

  function openModal(sel) {
    lastFocused = document.activeElement;
    const modal = $(sel);
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const focusable = modal.querySelector('button, [href], input, select, textarea');
    if (focusable) focusable.focus();
  }

  function closeModal(sel) {
    const modal = typeof sel === 'string' ? $(sel) : sel;
    modal.hidden = true;
    if (!$$('.modal:not([hidden])').length) document.body.classList.remove('modal-open');
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  function announce(msg) {
    const live = $('#sr-live');
    live.textContent = '';
    setTimeout(() => { live.textContent = msg; }, 30);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* =====================================================================
     Settings UI
     ===================================================================== */
  function syncSettingsForm() {
    $$('#grid-size-group button').forEach((b) => b.setAttribute('aria-pressed', String(parseInt(b.dataset.size, 10) === settings.gridSize)));
    const themeSel = $('#setting-theme');
    themeSel.innerHTML = '';
    Object.entries(THEMES).forEach(([key, t]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = t.name;
      themeSel.appendChild(opt);
    });
    themeSel.value = settings.theme;
    $('#setting-theme-desc').textContent = (THEMES[settings.theme] || THEMES.classic).description;
    $$('#color-mode-group button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === settings.colorMode)));
    $('#setting-large-text').checked = settings.largeText;
    $('#setting-high-contrast').checked = settings.highContrast;
    $('#setting-sound').checked = settings.sound;
    $('#setting-animations').checked = settings.animations;
    $('#setting-map').checked = settings.mapMode;
  }

  /* =====================================================================
     Wiring
     ===================================================================== */
  function bindEvents() {
    // Grid interactions (event delegation for speed)
    $('#bingo-grid').addEventListener('click', (e) => {
      const info = e.target.closest('.cell-info');
      if (info) { openDetail(parseInt(info.dataset.idx, 10)); return; }
      const btn = e.target.closest('.cell-toggle');
      if (btn) toggleSquare(parseInt(btn.dataset.idx, 10));
    });

    $('#btn-new-card').addEventListener('click', () => {
      if (walk && walk.squares.some((s) => s.done) && !walk.endedAt) {
        if (!confirm('Generate a new card? Your current walk will be saved so you can continue it later.')) return;
        saveWalkForLater();
      }
      newWalk();
    });
    $('#btn-start-walk').addEventListener('click', () => newWalk());
    $('#btn-reset').addEventListener('click', resetCard);
    $('#btn-save-walk').addEventListener('click', () => {
      saveWalkForLater();
    });
    $('#btn-export').addEventListener('click', () => openModal('#export-modal'));
    $('#btn-settings').addEventListener('click', () => { syncSettingsForm(); renderCustomPrompts(); openModal('#settings-modal'); });
    $('#btn-workshop').addEventListener('click', () => { renderTemplates(); openModal('#workshop-modal'); });
    $('#btn-location').addEventListener('click', requestLocationDisplay);

    // Modal close buttons + backdrop
    $$('.modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('[data-close]')) closeModal(modal);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const open = $$('.modal:not([hidden])');
        if (open.length) closeModal(open[open.length - 1]);
      }
    });

    // Square detail
    $('#detail-toggle').addEventListener('click', () => {
      if (detailIdx === null) return;
      toggleSquare(detailIdx);
      const sq = walk.squares[detailIdx];
      $('#detail-status').textContent = sq.done ? 'Completed ' + fmtDateTime(sq.completedAt) : 'Not completed yet';
      $('#detail-toggle').textContent = sq.done ? 'Mark as not done' : 'Mark as done';
    });
    $('#detail-note').addEventListener('change', () => {
      if (detailIdx === null) return;
      walk.squares[detailIdx].note = $('#detail-note').value.trim();
      persistWalk();
    });
    $('#photo-take').addEventListener('click', () => $('#photo-input-camera').click());
    $('#photo-upload').addEventListener('click', () => $('#photo-input-library').click());
    $('#photo-input-camera').addEventListener('change', (e) => { attachPhoto(e.target.files[0]); e.target.value = ''; });
    $('#photo-input-library').addEventListener('change', (e) => { attachPhoto(e.target.files[0]); e.target.value = ''; });
    $('#photo-remove').addEventListener('click', removePhoto);

    // Settings
    $('#grid-size-group').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-size]');
      if (!b) return;
      settings.gridSize = parseInt(b.dataset.size, 10);
      saveSettings();
      syncSettingsForm();
    });
    $('#color-mode-group').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-mode]');
      if (!b) return;
      settings.colorMode = b.dataset.mode;
      saveSettings();
      syncSettingsForm();
    });
    $('#setting-theme').addEventListener('change', (e) => {
      settings.theme = e.target.value;
      saveSettings();
      syncSettingsForm();
    });
    const bindToggle = (id, key) => {
      $(id).addEventListener('change', (e) => {
        settings[key] = e.target.checked;
        saveSettings();
        if (key === 'mapMode') renderRoute();
      });
    };
    bindToggle('#setting-large-text', 'largeText');
    bindToggle('#setting-high-contrast', 'highContrast');
    bindToggle('#setting-sound', 'sound');
    bindToggle('#setting-animations', 'animations');
    bindToggle('#setting-map', 'mapMode');
    $('#btn-add-prompt').addEventListener('click', addCustomPrompt);

    // Export
    $('#export-modal').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-export]');
      if (!b || !walk) return;
      const kind = b.dataset.export;
      const withPhotos = $('#export-photos').checked;
      const withNotes = $('#export-notes').checked;
      const withLocation = $('#export-location').checked;
      b.disabled = true;
      try {
        await ExportKit.export(kind, walk, { withPhotos, withNotes, withLocation });
      } catch (err) {
        console.error('Export failed', err);
        alert('Export failed: ' + err.message);
      } finally {
        b.disabled = false;
      }
    });

    // Workshop
    $('#btn-save-template').addEventListener('click', saveTemplateFromForm);
    $('#btn-import-code').addEventListener('click', () => importChallengeCode($('#challenge-code-input').value));
    $('#btn-tpl-from-current').addEventListener('click', () => {
      if (!walk) { alert('Start a walk first, then capture it as a template.'); return; }
      $('#tpl-name').value = walk.theme + ' (copy)';
      $('#tpl-size').value = String(walk.size);
      $('#tpl-prompts').value = walk.squares
        .map((s) => [s.title, s.description, s.example].filter(Boolean).join(' | '))
        .join('\n');
    });

    // Challenge links opened while the app is already running
    window.addEventListener('hashchange', checkUrlChallenge);

    // System theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applySettings);

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('#btn-install').hidden = false;
    });
    $('#btn-install').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $('#btn-install').hidden = true;
    });
  }

  /* =====================================================================
     Boot
     ===================================================================== */
  function boot() {
    loadSettings();
    applySettings();

    // Static branding
    $('#app-version').textContent = 'v' + APP_CONFIG.version;
    $('#footer-year').textContent = String(new Date().getFullYear());
    const gh = $('#github-link');
    gh.href = APP_CONFIG.githubRepo;
    const sup = APP_CONFIG.support;
    if (sup.patreon) $('#support-patreon').href = sup.patreon; else $('#support-patreon').closest('li').hidden = true;
    if (sup.kofi) $('#support-kofi').href = sup.kofi; else $('#support-kofi').closest('li').hidden = true;
    if (sup.mpesa) $('#support-mpesa-number').textContent = sup.mpesa; else $('#support-mpesa').closest('li').hidden = true;

    tickClock();
    clockTimer = setInterval(tickClock, 1000);
    elapsedTimer = setInterval(() => { if (walk && !walk.endedAt) renderElapsed(); }, 1000);

    bindEvents();

    const startedFromChallenge = checkUrlChallenge();
    if (!startedFromChallenge) {
      walk = Storage.getCurrentWalk();
    }
    renderAll();

    // Service worker (offline support)
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW registration failed', err));
      });
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
