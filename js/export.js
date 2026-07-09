/* =========================================================================
   export.js — export a walk as PNG, JPG, PDF, JSON or CSV, plus printable
   workshop sheets. No external libraries: the PDF is written by hand with
   the card embedded as a JPEG (DCTDecode), so everything works offline.
   ========================================================================= */

const ExportKit = (() => {
  'use strict';

  /* ---------------------------------------------------------------------
     Shared helpers
     --------------------------------------------------------------------- */
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function fmtDT(ts) {
    return ts ? new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '';
  }

  async function loadPhotoImage(photoId) {
    const blob = await Storage.getPhoto(photoId);
    if (!blob) return null;
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  /* ---------------------------------------------------------------------
     Canvas rendering of the bingo card
     --------------------------------------------------------------------- */
  function wrapText(ctx, text, maxWidth) {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    words.forEach((w) => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCover(ctx, img, x, y, w, h) {
    const ir = img.width / img.height;
    const cr = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
    else { sh = img.width / cr; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  async function renderCardCanvas(walk, opts) {
    const n = walk.size;
    const CELL = 220;
    const GAP = 12;
    const PAD = 48;
    const HEADER = 170;
    const FOOTER = 96;
    const W = PAD * 2 + n * CELL + (n - 1) * GAP;
    const H = HEADER + n * CELL + (n - 1) * GAP + FOOTER + PAD;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#f7f4ee';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ff6b4a';
    ctx.fillRect(0, 0, W, 10);

    // Header
    ctx.fillStyle = '#221f2e';
    ctx.font = '700 52px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('Photo Walk Bingo', PAD, 42);
    ctx.font = '400 26px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#6b6580';
    ctx.fillText('by Storitellah \u00B7 ' + walk.theme, PAD, 104);

    const done = walk.squares.filter((s) => s.done).length;
    const rightLines = [];
    rightLines.push(done + ' / ' + walk.squares.length + ' completed');
    rightLines.push('Started ' + fmtDT(walk.startedAt));
    if (walk.endedAt) rightLines.push('Finished ' + fmtDT(walk.endedAt));
    if (opts.withLocation && walk.startLocation) {
      rightLines.push('Start: ' + walk.startLocation.lat + ', ' + walk.startLocation.lon);
    }
    ctx.textAlign = 'right';
    ctx.font = '400 24px system-ui, -apple-system, sans-serif';
    rightLines.forEach((line, i) => ctx.fillText(line, W - PAD, 46 + i * 32));
    ctx.textAlign = 'left';

    // Preload photos
    const photoMap = new Map();
    if (opts.withPhotos) {
      await Promise.all(
        walk.squares.filter((s) => s.photoId).map(async (s) => {
          const img = await loadPhotoImage(s.photoId);
          if (img) photoMap.set(s.idx, img);
        })
      );
    }

    // Cells
    walk.squares.forEach((sq) => {
      const r = Math.floor(sq.idx / n);
      const c = sq.idx % n;
      const x = PAD + c * (CELL + GAP);
      const y = HEADER + r * (CELL + GAP);

      roundRect(ctx, x, y, CELL, CELL, 18);
      ctx.fillStyle = sq.done ? '#e8f7ec' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = sq.done ? '#4caf6d' : '#ddd8cc';
      ctx.lineWidth = sq.done ? 4 : 2;
      ctx.stroke();

      const img = photoMap.get(sq.idx);
      if (img) {
        ctx.save();
        roundRect(ctx, x + 3, y + 3, CELL - 6, CELL - 6, 15);
        ctx.clip();
        drawCover(ctx, img, x + 3, y + 3, CELL - 6, CELL - 6);
        ctx.fillStyle = 'rgba(20,16,30,0.42)';
        ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
        ctx.restore();
      }

      // Title (wrapped, centred)
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = img ? '#ffffff' : '#221f2e';
      ctx.textAlign = 'center';
      const lines = wrapText(ctx, sq.title, CELL - 36).slice(0, 4);
      const lh = 32;
      const ty = y + CELL / 2 - (lines.length * lh) / 2 + 4;
      lines.forEach((line, i) => ctx.fillText(line, x + CELL / 2, ty + i * lh));
      ctx.textAlign = 'left';

      // Check badge + completion time
      if (sq.done) {
        ctx.beginPath();
        ctx.arc(x + CELL - 28, y + 28, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#4caf6d';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('\u2713', x + CELL - 28, y + 17);
        ctx.textAlign = 'left';
        if (sq.completedAt) {
          ctx.font = '400 17px system-ui, sans-serif';
          ctx.fillStyle = img ? '#e8e5f0' : '#8a8499';
          ctx.textAlign = 'center';
          ctx.fillText(new Date(sq.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), x + CELL / 2, y + CELL - 28);
          ctx.textAlign = 'left';
        }
      }
    });

    // Footer
    ctx.fillStyle = '#6b6580';
    ctx.font = '400 22px system-ui, sans-serif';
    ctx.fillText('Photo Walk Bingo by Storitellah \u00B7 storitellah.com', PAD, H - FOOTER + 18);
    ctx.textAlign = 'right';
    ctx.fillText('Exported ' + fmtDT(Date.now()), W - PAD, H - FOOTER + 18);
    ctx.textAlign = 'left';

    return canvas;
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, quality);
    });
  }

  /* ---------------------------------------------------------------------
     Minimal PDF writer (single page, embedded JPEG via DCTDecode)
     --------------------------------------------------------------------- */
  async function jpegToPdfBlob(jpegBlob, pxW, pxH) {
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    // Fit onto A4 (595 x 842 pt) with margins, preserving aspect ratio.
    const A4W = 595, A4H = 842, M = 24;
    const scale = Math.min((A4W - M * 2) / pxW, (A4H - M * 2) / pxH);
    const w = pxW * scale, h = pxH * scale;
    const ox = (A4W - w) / 2, oy = (A4H - h) / 2;

    const enc = new TextEncoder();
    const parts = [];
    const offsets = [];
    let length = 0;
    const push = (data) => {
      const bytes = typeof data === 'string' ? enc.encode(data) : data;
      parts.push(bytes);
      length += bytes.length;
    };
    const beginObj = () => offsets.push(length);

    const content = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + ox.toFixed(2) + ' ' + oy.toFixed(2) + ' cm /Im0 Do Q';

    push('%PDF-1.4\n');
    beginObj(); push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    beginObj(); push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    beginObj(); push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + A4W + ' ' + A4H + '] /Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>\nendobj\n');
    beginObj();
    push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pxW + ' /Height ' + pxH +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpegBytes.length + ' >>\nstream\n');
    push(jpegBytes);
    push('\nendstream\nendobj\n');
    beginObj(); push('5 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');

    const xrefStart = length;
    let xref = 'xref\n0 6\n0000000000 65535 f \n';
    offsets.forEach((off) => { xref += String(off).padStart(10, '0') + ' 00000 n \n'; });
    push(xref);
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF');

    return new Blob(parts, { type: 'application/pdf' });
  }

  /* ---------------------------------------------------------------------
     Data exports
     --------------------------------------------------------------------- */
  async function exportJSON(walk, opts) {
    const data = {
      app: 'Photo Walk Bingo by Storitellah',
      version: APP_CONFIG.version,
      exportedAt: new Date().toISOString(),
      theme: walk.theme,
      gridSize: walk.size,
      startedAt: new Date(walk.startedAt).toISOString(),
      endedAt: walk.endedAt ? new Date(walk.endedAt).toISOString() : null,
      startLocation: opts.withLocation ? walk.startLocation : undefined,
      achievements: walk.achievements,
      squares: await Promise.all(walk.squares.map(async (s) => {
        const out = {
          index: s.idx,
          title: s.title,
          description: s.description || undefined,
          completed: s.done,
          completedAt: s.completedAt ? new Date(s.completedAt).toISOString() : null,
        };
        if (opts.withNotes && s.note) out.note = s.note;
        if (opts.withLocation && s.location) out.location = { lat: s.location.lat, lon: s.location.lon };
        if (opts.withPhotos && s.photoId) {
          const blob = await Storage.getPhoto(s.photoId);
          if (blob) out.photo = await blobToDataURL(blob);
        }
        return out;
      })),
    };
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'photo-walk-bingo-' + stamp() + '.json');
  }

  function csvEscape(v) {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportCSV(walk, opts) {
    const header = ['index', 'title', 'description', 'completed', 'completed_at'];
    if (opts.withNotes) header.push('note');
    if (opts.withLocation) header.push('latitude', 'longitude');
    header.push('has_photo');
    const rows = [header.join(',')];
    walk.squares.forEach((s) => {
      const row = [s.idx + 1, s.title, s.description || '', s.done ? 'yes' : 'no', s.completedAt ? new Date(s.completedAt).toISOString() : ''];
      if (opts.withNotes) row.push(s.note || '');
      if (opts.withLocation) row.push(s.location ? s.location.lat : '', s.location ? s.location.lon : '');
      row.push(s.photoId ? 'yes' : 'no');
      rows.push(row.map(csvEscape).join(','));
    });
    // Metadata footer rows for facilitators collating participant results.
    rows.push('');
    rows.push(['# theme', walk.theme].map(csvEscape).join(','));
    rows.push(['# started', new Date(walk.startedAt).toISOString()].join(','));
    rows.push(['# ended', walk.endedAt ? new Date(walk.endedAt).toISOString() : ''].join(','));
    downloadBlob(new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'photo-walk-bingo-' + stamp() + '.csv');
  }

  /* ---------------------------------------------------------------------
     Printable workshop sheets
     --------------------------------------------------------------------- */
  function shuffleCopy(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function printSheets(template) {
    const countRaw = prompt('How many randomized sheets do you want to print?', '4');
    if (countRaw === null) return;
    const count = Math.min(50, Math.max(1, parseInt(countRaw, 10) || 1));
    const n = template.size;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    let sheets = '';
    for (let k = 0; k < count; k++) {
      let picked = shuffleCopy(template.prompts).slice(0, n * n);
      while (picked.length < n * n) picked = picked.concat(shuffleCopy(template.prompts).slice(0, n * n - picked.length));
      if (n % 2 === 1) picked[Math.floor((n * n) / 2)] = { title: 'Photographer\u2019s Choice' };
      const cells = picked.map((p) => '<div class="c"><span>' + esc(p.title) + '</span></div>').join('');
      sheets += '<section class="sheet"><h1>Photo Walk Bingo <small>by Storitellah</small></h1>' +
        '<p class="meta">' + esc(template.name) + ' \u00B7 Name: ______________________ \u00B7 Date: ____________</p>' +
        '<div class="g" style="--n:' + n + '">' + cells + '</div>' +
        '<p class="foot">storitellah.com \u00B7 Photograph each prompt, tick the square. Full row = BINGO!</p></section>';
    }

    const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Print — Photo Walk Bingo</title><style>' +
      '*{box-sizing:border-box;margin:0}body{font-family:system-ui,-apple-system,sans-serif;color:#111}' +
      '.sheet{page-break-after:always;padding:12mm}h1{font-size:20pt}h1 small{font-weight:400;font-size:11pt;color:#555}' +
      '.meta{margin:4mm 0 5mm;font-size:10pt;color:#333}' +
      '.g{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:2mm;width:100%}' +
      '.c{border:1.5px solid #222;border-radius:2mm;aspect-ratio:1;display:flex;align-items:center;justify-content:center;text-align:center;padding:2mm;font-size:' + (n === 5 ? '9' : n === 4 ? '10.5' : '13') + 'pt;font-weight:600}' +
      '.foot{margin-top:5mm;font-size:9pt;color:#555}@media print{.sheet{padding:0}}' +
      '</style></head><body>' + sheets + '</body></html>';

    const win = window.open('', '_blank');
    if (!win) { alert('Please allow pop-ups to print bingo sheets.'); return; }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  }

  /* ---------------------------------------------------------------------
     Public API
     --------------------------------------------------------------------- */
  async function doExport(kind, walk, opts) {
    if (kind === 'json') return exportJSON(walk, opts);
    if (kind === 'csv') return exportCSV(walk, opts);

    const canvas = await renderCardCanvas(walk, opts);
    if (kind === 'png') {
      downloadBlob(await canvasToBlob(canvas, 'image/png'), 'photo-walk-bingo-' + stamp() + '.png');
    } else if (kind === 'jpg') {
      downloadBlob(await canvasToBlob(canvas, 'image/jpeg', 0.9), 'photo-walk-bingo-' + stamp() + '.jpg');
    } else if (kind === 'pdf') {
      const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.9);
      downloadBlob(await jpegToPdfBlob(jpeg, canvas.width, canvas.height), 'photo-walk-bingo-' + stamp() + '.pdf');
    } else {
      throw new Error('Unknown export type: ' + kind);
    }
  }

  return { export: doExport, printSheets };
})();
