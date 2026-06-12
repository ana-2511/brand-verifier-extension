/* ═══════════════════════════════════════════════════════
   DataCheck — app.js
   Price & Quantity Comparison Tool · Chrome Extension
   Supports up to 10 lakh (1,000,000) rows
═══════════════════════════════════════════════════════ */

const CHUNK   = 50000;
const MAX_ROWS = 1000000;

/* ─── MODE CONFIG ─────────────────────────────────── */
const MODES = {
  price: {
    accent:       '#c8f04a',
    accentDim:    'rgba(200,240,74,0.12)',
    accentDim2:   'rgba(200,240,74,0.05)',
    accentBorder: 'rgba(200,240,74,0.22)',
    accentText:   '#0a0a0f',
    orbColor:     'radial-gradient(ellipse, rgba(200,240,74,0.07) 0%, transparent 70%)',
    eyebrow:      '⚡ Instant Price Analysis',
    heroEm:       'Instantly.',
    sub:          'Upload your Excel file with SKU, MP Price and DB Price columns. Get a clean, color-coded comparison with a downloadable result — in seconds.',
    navPill:      'Price Checker',
    colHint:      ['SKU', 'MP Price', 'DB Price'],
    skuAlias:     ['sku'],
    col1Alias:    ['mpprice','mp price','marketplaceprice','mp_price'],
    col2Alias:    ['dbprice','db price','databaseprice','db_price'],
    col1Label:    'MP Price',
    col2Label:    'DB Price',
    statusLabel:  'Price Status',
    exportFile:   'price_comparison_result.xlsx',
    statuses: {
      1: { label:'Status 1 – DB Price is Higher',  color:'#ff6b6b', bg:'rgba(255,107,107,0.10)', border:'rgba(255,107,107,0.22)', cardTop:'#ff6b6b', desc:'DB Price > MP Price' },
      2: { label:'Status 2 – MP Price is Higher',  color:'#60a5fa', bg:'rgba(96,165,250,0.10)',  border:'rgba(96,165,250,0.22)',  cardTop:'#60a5fa', desc:'MP Price > DB Price' },
      3: { label:'Status 3 – Prices are Equal',    color:'#c8f04a', bg:'rgba(200,240,74,0.10)',  border:'rgba(200,240,74,0.22)',  cardTop:'#c8f04a', desc:'DB Price = MP Price' },
    },
    getStatus(mp, db) {
      const m = parseFloat(String(mp).replace(/[^0-9.\-]/g,''));
      const d = parseFloat(String(db).replace(/[^0-9.\-]/g,''));
      if (isNaN(m) || isNaN(d)) return null;
      if (d > m) return 1;
      if (m > d) return 2;
      return 3;
    },
    legend: [
      { dot:'#ff6b6b', glow:'#ff6b6b', label:'<strong>Status 1</strong> — DB Price is Higher' },
      { dot:'#60a5fa', glow:'#60a5fa', label:'<strong>Status 2</strong> — MP Price is Higher' },
      { dot:'#c8f04a', glow:'#c8f04a', label:'<strong>Status 3</strong> — Prices are Equal' },
    ],
    summaryCount: 3,
  },

  qty: {
    accent:       '#a78bfa',
    accentDim:    'rgba(167,139,250,0.12)',
    accentDim2:   'rgba(167,139,250,0.05)',
    accentBorder: 'rgba(167,139,250,0.22)',
    accentText:   '#0a0a0f',
    orbColor:     'radial-gradient(ellipse, rgba(167,139,250,0.08) 0%, transparent 70%)',
    eyebrow:      '📦 Instant Quantity Analysis',
    heroEm:       'Precisely.',
    sub:          'Upload your Excel file with SKU, MP Quantity and DB Quantity columns. Instantly identify stock gaps, overages, and zero-inventory alerts.',
    navPill:      'Quantity Checker',
    colHint:      ['SKU', 'MP Quantity', 'DB Quantity'],
    skuAlias:     ['sku'],
    col1Alias:    ['mpquantity','mp quantity','mpqty','mp_quantity','mp_qty'],
    col2Alias:    ['dbquantity','db quantity','dbqty','db_quantity','db_qty'],
    col1Label:    'MP Quantity',
    col2Label:    'DB Quantity',
    statusLabel:  'Quantity Status',
    exportFile:   'quantity_comparison_result.xlsx',
    statuses: {
      1: { label:'Status 1 – DB Qty is Higher',         color:'#fb923c', bg:'rgba(251,146,60,0.10)',  border:'rgba(251,146,60,0.22)',  cardTop:'#fb923c', desc:'DB Qty > MP Qty' },
      2: { label:'Status 2 – MP Qty is Higher',         color:'#60a5fa', bg:'rgba(96,165,250,0.10)', border:'rgba(96,165,250,0.22)',  cardTop:'#60a5fa', desc:'MP Qty > DB Qty' },
      3: { label:'Status 3 – Quantities are Equal',     color:'#a78bfa', bg:'rgba(167,139,250,0.10)',border:'rgba(167,139,250,0.22)', cardTop:'#a78bfa', desc:'DB Qty = MP Qty' },
      4: { label:'Status 4 – DB is Zero, MP Present',   color:'#f43f5e', bg:'rgba(244,63,94,0.10)',  border:'rgba(244,63,94,0.22)',   cardTop:'#f43f5e', desc:'DB=0, MP>0' },
    },
    getStatus(mp, db) {
      const m = parseFloat(String(mp).replace(/[^0-9.\-]/g,''));
      const d = parseFloat(String(db).replace(/[^0-9.\-]/g,''));
      if (isNaN(m) || isNaN(d)) return null;
      if (d === 0 && m > 0) return 4;
      if (d > m) return 1;
      if (m > d) return 2;
      return 3;
    },
    legend: [
      { dot:'#fb923c', glow:'#fb923c', label:'<strong>Status 1</strong> — DB Qty is Higher' },
      { dot:'#60a5fa', glow:'#60a5fa', label:'<strong>Status 2</strong> — MP Qty is Higher' },
      { dot:'#a78bfa', glow:'#a78bfa', label:'<strong>Status 3</strong> — Quantities are Equal' },
      { dot:'#f43f5e', glow:'#f43f5e', label:'<strong>Status 4</strong> — DB Zero, MP Present' },
    ],
    summaryCount: 4,
  },
};

/* ─── STATE ───────────────────────────────────────── */
let currentMode = 'price';
let allRows     = [];

/* ─── MODE SWITCHING ──────────────────────────────── */
function setMode(mode) {
  currentMode = mode;
  const cfg = MODES[mode];

  document.getElementById('orb').style.background = cfg.orbColor;

  document.getElementById('navAccent').style.color = cfg.accent;
  const navPill = document.getElementById('navPill');
  navPill.textContent  = cfg.navPill;
  navPill.style.color  = cfg.accent;
  navPill.style.background = cfg.accentDim;
  navPill.style.border = `1px solid ${cfg.accentBorder}`;

  const bP = document.getElementById('btnPrice');
  const bQ = document.getElementById('btnQty');
  bP.className = 'mode-btn' + (mode === 'price' ? ' active-price' : '');
  bQ.className = 'mode-btn' + (mode === 'qty'   ? ' active-qty'   : '');

  document.getElementById('eyebrow').textContent   = cfg.eyebrow;
  document.getElementById('eyebrow').style.color   = cfg.accent;
  document.getElementById('eyebrow').style.background = cfg.accentDim;
  document.getElementById('eyebrow').style.border  = `1px solid ${cfg.accentBorder}`;
  document.getElementById('heroEm').style.color    = cfg.accent;
  document.getElementById('heroSub').textContent   = cfg.sub;

  document.getElementById('legend').innerHTML = cfg.legend.map(l =>
    `<div class="legend-item"><div class="dot" style="background:${l.dot};box-shadow:0 0 6px ${l.glow}"></div>${l.label}</div>`
  ).join('');

  document.getElementById('colList').innerHTML = cfg.colHint.map(c =>
    `<span style="font-family:var(--font-mono);color:${cfg.accent};background:${cfg.accentDim};border:1px solid ${cfg.accentBorder};padding:1px 8px;border-radius:4px;margin:0 2px">${c}</span>`
  ).join(' · ');

  const uploadIconEl = document.getElementById('uploadIcon');
  uploadIconEl.style.background = cfg.accentDim;
  uploadIconEl.style.border     = `1px solid ${cfg.accentBorder}`;
  uploadIconEl.querySelector('svg').style.color = cfg.accent;

  document.getElementById('dropzone').style.borderColor = '';
  document.getElementById('dropzone').onmouseenter = function() { this.style.borderColor = cfg.accent; };
  document.getElementById('dropzone').onmouseleave = function() { if (!this.classList.contains('drag')) this.style.borderColor = ''; };
  document.getElementById('fileNameDisplay').style.color = cfg.accent;

  const dlBtn = document.getElementById('dlBtn');
  dlBtn.style.background = cfg.accent;
  dlBtn.style.color      = cfg.accentText;
  dlBtn.onmouseenter = () => { dlBtn.style.boxShadow = `0 8px 24px ${cfg.accentDim}`; };
  dlBtn.onmouseleave = () => { dlBtn.style.boxShadow = ''; };

  const rcb = document.getElementById('rowCountBadge');
  rcb.style.color      = cfg.accent;
  rcb.style.background = cfg.accentDim;
  rcb.style.border     = `1px solid ${cfg.accentBorder}`;

  allRows = [];
  document.getElementById('resultsSection').style.display = 'none';
  document.getElementById('errorBox').style.display       = 'none';
  document.getElementById('fileNameDisplay').textContent  = '';
  document.getElementById('fileInput').value              = '';

  document.getElementById('summaryGrid').className = `summary-grid cols-${cfg.summaryCount}`;
}

/* ─── HELPERS ─────────────────────────────────────── */
function findKey(keys, candidates) {
  return keys.find(k => candidates.includes(k.toLowerCase().replace(/[\s_]/g,'')));
}

function showError(msg) {
  const e = document.getElementById('errorBox');
  e.textContent  = '⚠ ' + msg;
  e.style.display = 'block';
  document.getElementById('resultsSection').style.display = 'none';
}

/* ─── LOADER / PROGRESS ───────────────────────────── */
function setProgress(pct) {
  const pb = document.getElementById('progressBar');
  const pw = document.getElementById('progressWrap');
  if (!pb || !pw) return;
  pw.classList.add('show');
  pb.style.width = pct + '%';
  if (pct >= 100) setTimeout(() => { pw.classList.remove('show'); pb.style.width = '0%'; }, 400);
}

function setLoaderText(title, sub) {
  const t = document.getElementById('loadingTitle');
  const s = document.getElementById('loadingSubtext');
  if (t) t.textContent = title;
  if (s) s.textContent = sub;
}

function showOverlay(accentColor, fileName, fileSize) {
  const ov = document.getElementById('loadingOverlay');
  const sr = document.getElementById('spinnerRing');
  const fm = document.getElementById('loadingFileMeta');
  if (!ov) return;
  if (sr) sr.style.borderTopColor = accentColor;
  if (fm) fm.textContent = fileName + (fileSize ? ' · ' + (fileSize / 1048576).toFixed(2) + ' MB' : '');
  setLoaderText('Reading your file…', 'Parsing rows — please wait');
  ov.classList.add('show');
}

function hideOverlay() {
  const ov = document.getElementById('loadingOverlay');
  if (ov) ov.classList.remove('show');
  setProgress(100);
}

/* ─── CHUNKED STATUS ASSIGNMENT ──────────────────── */
function assignStatusesChunked(rawData, cfg, skuKey, col1Key, col2Key, onProgress, onDone) {
  const total  = Math.min(rawData.length, MAX_ROWS);
  const result = new Array(total);
  let i = 0;

  function tick() {
    const end = Math.min(i + CHUNK, total);
    for (; i < end; i++) {
      const row = rawData[i];
      result[i] = {
        idx:    i + 1,
        sku:    row[skuKey]  ?? '',
        col1:   row[col1Key] ?? '',
        col2:   row[col2Key] ?? '',
        status: cfg.getStatus(row[col1Key], row[col2Key]),
      };
    }
    onProgress(Math.round((i / total) * 100));
    if (i < total) { setTimeout(tick, 0); }
    else           { onDone(result); }
  }
  setTimeout(tick, 0);
}

/* ─── RENDER PREVIEW (200 rows) ──────────────────── */
function renderPreview(rows, cfg) {
  document.getElementById('theadRow').innerHTML =
    `<th>#</th><th>SKU</th><th>${cfg.col1Label}</th><th>${cfg.col2Label}</th><th>${cfg.statusLabel}</th>`;

  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  const frag    = document.createDocumentFragment();
  const preview = rows.slice(0, 200);
  preview.forEach(r => {
    const st = r.status ? cfg.statuses[r.status] : null;
    const tr = document.createElement('tr');
    tr.innerHTML =
      `<td class="sku-cell" style="color:var(--muted)">${r.idx}</td>` +
      `<td class="sku-cell">${r.sku}</td>` +
      `<td class="val-cell">${r.col1}</td>` +
      `<td class="val-cell">${r.col2}</td>` +
      `<td>${st
        ? `<span class="badge" style="background:${st.bg};color:${st.color};border:1px solid ${st.border}">${st.label}</span>`
        : '<span style="color:var(--muted)">—</span>'
      }</td>`;
    frag.appendChild(tr);
  });
  tbody.appendChild(frag);
}

/* ─── MAIN processData ────────────────────────────── */
function processData(rawData) {
  document.getElementById('errorBox').style.display = 'none';
  if (!rawData.length) { hideOverlay(); showError('File appears to be empty.'); return; }

  if (rawData.length > MAX_ROWS) {
    hideOverlay();
    showError(`File has ${rawData.length.toLocaleString()} rows which exceeds the 10 lakh limit. Please split the file.`);
    return;
  }

  const cfg  = MODES[currentMode];
  const keys = Object.keys(rawData[0]);

  const skuKey  = findKey(keys, cfg.skuAlias);
  const col1Key = findKey(keys, cfg.col1Alias);
  const col2Key = findKey(keys, cfg.col2Alias);

  if (!skuKey || !col1Key || !col2Key) {
    hideOverlay();
    showError(`Could not find required columns. Found: ${keys.join(', ')}. Expected: ${cfg.colHint.join(', ')}.`);
    return;
  }

  setLoaderText('Processing rows…', `Assigning statuses to ${rawData.length.toLocaleString()} rows`);
  setProgress(10);

  assignStatusesChunked(rawData, cfg, skuKey, col1Key, col2Key,
    (pct) => {
      setProgress(10 + Math.round(pct * 0.75));
      setLoaderText('Processing rows…', `${Math.round(pct)}% complete — ${rawData.length.toLocaleString()} rows`);
    },
    (rows) => {
      allRows = rows;

      const counts = {};
      Object.keys(cfg.statuses).forEach(s => counts[s] = 0);
      rows.forEach(r => { if (r.status) counts[r.status]++; });

      document.getElementById('summaryGrid').innerHTML = Object.entries(cfg.statuses).map(([s, st]) => `
        <div class="stat-card">
          <div style="position:absolute;top:0;left:0;right:0;height:2px;background:${st.cardTop}"></div>
          <div class="stat-label">Status ${s}</div>
          <div class="stat-num" style="color:${st.color}">${counts[s].toLocaleString()}</div>
          <div class="stat-desc">${st.desc}</div>
        </div>
      `).join('');

      renderPreview(rows, cfg);

      document.getElementById('rowCountBadge').textContent = `${rows.length.toLocaleString()} rows`;
      document.getElementById('dlLabel').textContent = `Download Result Excel (${rows.length.toLocaleString()} rows)`;

      const more = document.getElementById('moreNote');
      if (rows.length > 200) {
        more.style.display = 'block';
        more.textContent   = `↑ Showing first 200 of ${rows.length.toLocaleString()} rows — all rows included in the downloaded file.`;
      } else { more.style.display = 'none'; }

      hideOverlay();
      const rs = document.getElementById('resultsSection');
      rs.style.display = 'block';
      setTimeout(() => rs.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }
  );
}

/* ─── readFile: Web Worker (extension URL) ─────────── */
function readFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['xlsx','xls','csv'].includes(ext)) { showError('Please upload a .xlsx, .xls, or .csv file.'); return; }
  document.getElementById('fileNameDisplay').textContent = '📄 ' + file.name;

  const cfg = MODES[currentMode];
  showOverlay(cfg.accent, file.name, file.size);
  setProgress(5);

  const reader = new FileReader();
  reader.onload = e => {
    const buf = e.target.result;
    try {
      // In Chrome extension, worker must be loaded via extension URL (no Blob allowed by CSP)
      const workerUrl = chrome.runtime.getURL('worker.js');
      const worker    = new Worker(workerUrl);
      worker.onmessage = ev => {
        worker.terminate();
        if (ev.data.ok) {
          setProgress(10);
          processData(ev.data.data);
        } else {
          hideOverlay();
          showError('Could not parse the file: ' + ev.data.error);
        }
      };
      worker.onerror = () => { worker.terminate(); mainThreadParse(buf); };
      worker.postMessage({ buf }, [buf]);
    } catch (_) {
      mainThreadParse(buf);
    }
  };
  reader.readAsArrayBuffer(file);
}

function mainThreadParse(buf) {
  try {
    setLoaderText('Parsing file…', 'Running in compatibility mode');
    setTimeout(() => {
      const wb   = XLSX.read(buf, { type: 'array', dense: true });
      const ws   = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(ws, { defval: '' });
      setProgress(10);
      processData(data);
    }, 30);
  } catch {
    hideOverlay();
    showError('Could not parse the file. Please check the format.');
  }
}

/* ─── EXPORT ──────────────────────────────────────── */
function exportFile() {
  const cfg   = MODES[currentMode];
  const BATCH = 100000;
  const aoa   = [['SKU', cfg.col1Label, cfg.col2Label, cfg.statusLabel]];

  for (let i = 0; i < allRows.length; i += BATCH) {
    allRows.slice(i, i + BATCH).forEach(r => {
      aoa.push([r.sku, r.col1, r.col2, r.status ? cfg.statuses[r.status].label : 'N/A']);
    });
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{wch:22},{wch:16},{wch:16},{wch:40}];
  XLSX.utils.book_append_sheet(wb, ws, 'Comparison');
  XLSX.writeFile(wb, cfg.exportFile);
}

/* ─── EVENT WIRING ────────────────────────────────── */
function handleFileInput(e) { if (e.target.files[0]) readFile(e.target.files[0]); }
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('dropzone').classList.remove('drag');
  if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]);
}

window.addEventListener('DOMContentLoaded', () => {
  setMode('price');

  document.getElementById('btnPrice').addEventListener('click', () => setMode('price'));
  document.getElementById('btnQty').addEventListener('click',   () => setMode('qty'));
  document.getElementById('fileInput').addEventListener('change', handleFileInput);
  document.getElementById('dlBtn').addEventListener('click', exportFile);

  const dz = document.getElementById('dropzone');
  dz.addEventListener('click', () => document.getElementById('fileInput').click());
  dz.addEventListener('dragover',  e => { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
  dz.addEventListener('drop', handleDrop);
});
