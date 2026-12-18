'use strict';

/* =========================================================
 * Yıllık Birikim Takip
 * Veriler tarayıcının localStorage alanında saklanır.
 * Model: { version, goals: { "2026": 120000 }, entries: [ {id,type,amount,date,category,note} ] }
 * ======================================================= */

const STORAGE_KEY = 'yillik-birikim-takip:v1';
const THEME_KEY = 'yillik-birikim-takip:theme';
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const $ = (sel) => document.querySelector(sel);
const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
const moneyShort = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
const fmt = (n) => money.format(n || 0);
const fmtShort = (n) => moneyShort.format(n || 0);

/* ---------- Durum ---------- */
let state = load();
let currentYear = new Date().getFullYear();
let editingId = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) {
    console.warn('Kayıtlı veri okunamadı:', e);
  }
  return { version: 1, goals: {}, entries: [] };
}

function normalize(data) {
  if (!data || typeof data !== 'object') throw new Error('Geçersiz veri');
  const goals = {};
  Object.entries(data.goals || {}).forEach(([y, v]) => {
    const n = Number(v);
    if (/^\d{4}$/.test(y) && n >= 0) goals[y] = n;
  });
  const entries = (Array.isArray(data.entries) ? data.entries : [])
    .filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && Number(e.amount) > 0)
    .map((e) => ({
      id: String(e.id || uid()),
      type: e.type === 'out' ? 'out' : 'in',
      amount: Math.round(Number(e.amount) * 100) / 100,
      date: e.date,
      category: String(e.category || 'Diğer').slice(0, 40),
      note: String(e.note || '').slice(0, 120),
    }));
  return { version: 1, goals, entries };
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    alert('Veriler kaydedilemedi: tarayıcı depolama alanı kullanılamıyor.');
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- Hesaplamalar ---------- */
function yearEntries(year = currentYear) {
  return state.entries
    .filter((e) => e.date.startsWith(year + '-'))
    .sort((a, b) => (b.date.localeCompare(a.date)) || b.id.localeCompare(a.id));
}

function monthlyStats(year = currentYear) {
  const months = MONTHS.map(() => ({ in: 0, out: 0 }));
  yearEntries(year).forEach((e) => {
    const m = Number(e.date.slice(5, 7)) - 1;
    months[m][e.type] += e.amount;
  });
  let cum = 0;
  return months.map((m) => {
    const net = m.in - m.out;
    cum += net;
    return { ...m, net, cum };
  });
}

/** Hesaplamalarda "kalan ay" sayısı: geçmiş yıl 0, gelecek yıl 12, bu yıl bulunduğumuz ay dahil. */
function remainingMonths(year) {
  const now = new Date();
  const y = now.getFullYear();
  if (year < y) return 0;
  if (year > y) return 12;
  return 12 - now.getMonth();
}

/** Ortalama için geçen ay sayısı. */
function elapsedMonths(year) {
  const now = new Date();
  const y = now.getFullYear();
  if (year < y) return 12;
  if (year > y) return 0;
  return now.getMonth() + 1;
}

/* ---------- Görünüm ---------- */
function render() {
  renderYearSelect();
  renderSummary();
  renderMonths();
  renderFilters();
  renderEntries();
  drawChart();
}

function renderYearSelect() {
  const sel = $('#yearSelect');
  const years = new Set([currentYear, new Date().getFullYear()]);
  state.entries.forEach((e) => years.add(Number(e.date.slice(0, 4))));
  Object.keys(state.goals).forEach((y) => years.add(Number(y)));
  const sorted = [...years].sort((a, b) => b - a);
  sel.innerHTML = sorted.map((y) => `<option value="${y}">${y}</option>`).join('');
  sel.value = String(currentYear);
}

function renderSummary() {
  const stats = monthlyStats();
  const totalIn = stats.reduce((s, m) => s + m.in, 0);
  const totalOut = stats.reduce((s, m) => s + m.out, 0);
  const total = totalIn - totalOut;
  const goal = state.goals[currentYear] || 0;

  $('#goalValue').textContent = goal ? fmt(goal) : 'Belirlenmedi';
  $('#goalInput').value = goal || '';
  $('#totalValue').textContent = fmt(total);
  $('#totalValue').className = 'big ' + (total < 0 ? 'neg' : '');
  $('#flowValue').textContent = `Giriş ${fmtShort(totalIn)} · Çıkış ${fmtShort(totalOut)}`;

  const pct = goal ? Math.max(0, Math.min(100, (total / goal) * 100)) : 0;
  $('#progressValue').textContent = goal ? `%${pct.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}` : '—';
  $('#progressFill').style.width = pct + '%';
  $('#progressFill').classList.toggle('done', goal > 0 && total >= goal);
  $('#progressBar').setAttribute('aria-valuenow', String(Math.round(pct)));

  const remaining = goal - total;
  const left = remainingMonths(currentYear);
  if (!goal) {
    $('#remainingValue').textContent = 'Hedef belirlenmedi';
    $('#neededValue').textContent = '—';
  } else if (remaining <= 0) {
    $('#remainingValue').textContent = `🎉 Hedefe ulaşıldı! (+${fmtShort(-remaining)})`;
    $('#neededValue').textContent = fmtShort(0);
  } else {
    $('#remainingValue').textContent = `Kalan: ${fmt(remaining)}`;
    $('#neededValue').textContent = left > 0 ? fmtShort(remaining / left) : 'Yıl bitti';
  }

  const elapsed = elapsedMonths(currentYear);
  $('#avgValue').textContent = elapsed
    ? `Aylık ortalama: ${fmtShort(total / elapsed)}`
    : 'Aylık ortalama: —';
}

function renderMonths() {
  const stats = monthlyStats();
  const now = new Date();
  const rows = stats.map((m, i) => {
    const isCurrent = currentYear === now.getFullYear() && i === now.getMonth();
    return `<tr class="${isCurrent ? 'current' : ''}">
      <td>${MONTHS[i]}</td>
      <td class="num">${m.in ? fmt(m.in) : '—'}</td>
      <td class="num">${m.out ? fmt(m.out) : '—'}</td>
      <td class="num ${m.net > 0 ? 'pos' : m.net < 0 ? 'neg' : ''}">${m.net ? fmt(m.net) : '—'}</td>
      <td class="num">${fmt(m.cum)}</td>
    </tr>`;
  });
  $('#monthsBody').innerHTML = rows.join('');
}

function renderFilters() {
  const mf = $('#monthFilter');
  const cf = $('#categoryFilter');
  const mVal = mf.value;
  const cVal = cf.value;
  mf.innerHTML = '<option value="">Tüm aylar</option>' +
    MONTHS.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`).join('');
  const cats = [...new Set(yearEntries().map((e) => e.category))].sort((a, b) => a.localeCompare(b, 'tr'));
  cf.innerHTML = '<option value="">Tüm kategoriler</option>' +
    cats.map((c) => `<option>${escapeHtml(c)}</option>`).join('');
  mf.value = mVal;
  cf.value = cats.includes(cVal) ? cVal : '';
}

function renderEntries() {
  const q = $('#search').value.trim().toLocaleLowerCase('tr');
  const m = $('#monthFilter').value;
  const c = $('#categoryFilter').value;
  const all = yearEntries();
  const list = all.filter((e) =>
    (!m || e.date.slice(5, 7) === m) &&
    (!c || e.category === c) &&
    (!q || (e.note + ' ' + e.category).toLocaleLowerCase('tr').includes(q)));

  $('#entries').innerHTML = list.map((e) => {
    const d = new Date(e.date + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    return `<li class="entry ${e.type}" data-id="${e.id}">
      <span class="entry-icon" aria-hidden="true">${e.type === 'in' ? '↑' : '↓'}</span>
      <div>
        <div class="entry-title">${escapeHtml(e.category)}</div>
        <div class="entry-sub">${d}${e.note ? ' · ' + escapeHtml(e.note) : ''}</div>
      </div>
      <span class="entry-amount">${e.type === 'in' ? '+' : '−'}${fmt(e.amount)}</span>
      <span class="entry-actions">
        <button type="button" data-action="edit" aria-label="Düzenle">✎</button>
        <button type="button" data-action="delete" aria-label="Sil">🗑</button>
      </span>
    </li>`;
  }).join('');

  const empty = $('#emptyMsg');
  empty.hidden = list.length > 0;
  empty.textContent = all.length
    ? 'Filtreye uyan kayıt bulunamadı.'
    : 'Bu yıl için henüz kayıt yok. İlk birikiminizi ekleyin!';
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

/* ---------- Grafik (bağımlılıksız canvas) ---------- */
let chartBars = [];

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function drawChart() {
  const canvas = $('#chart');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = 260;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.height = h + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const stats = monthlyStats();
  const goal = state.goals[currentYear] || 0;
  const values = stats.flatMap((m) => [m.net, m.cum]).concat([goal, 0]);
  let max = Math.max(...values);
  let min = Math.min(...values);
  if (max === min) max = min + 1;
  const pad = (max - min) * 0.08;
  max += pad;
  if (min < 0) min -= pad;

  const left = 64, right = 12, top = 12, bottom = 28;
  const plotW = w - left - right;
  const plotH = h - top - bottom;
  const y = (v) => top + (max - v) / (max - min) * plotH;
  const step = plotW / 12;

  const muted = cssVar('--muted');
  const border = cssVar('--border');
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = muted;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;

  // Yatay çizgiler
  const ticks = 4;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= ticks; i++) {
    const v = min + (max - min) * (i / ticks);
    const yy = Math.round(y(v)) + 0.5;
    ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(w - right, yy); ctx.stroke();
    ctx.fillText(compact(v), left - 8, yy);
  }
  // Sıfır çizgisi
  if (min < 0) {
    ctx.strokeStyle = muted;
    const yy = Math.round(y(0)) + 0.5;
    ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(w - right, yy); ctx.stroke();
  }

  // Ay etiketleri
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  MONTHS.forEach((m, i) => ctx.fillText(m.slice(0, 3), left + step * i + step / 2, h - bottom + 8));

  // Çubuklar
  const inColor = cssVar('--in');
  const outColor = cssVar('--out');
  const barW = Math.max(4, step * 0.5);
  chartBars = stats.map((m, i) => {
    const x = left + step * i + (step - barW) / 2;
    const y0 = y(0);
    const y1 = y(m.net);
    ctx.fillStyle = m.net >= 0 ? inColor : outColor;
    roundRect(ctx, x, Math.min(y0, y1), barW, Math.abs(y1 - y0), 4);
    return { x: left + step * i, w: step, m, i };
  });

  // Hedef çizgisi
  if (goal) {
    ctx.strokeStyle = cssVar('--goal');
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(left, y(goal)); ctx.lineTo(w - right, y(goal)); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Kümülatif çizgi
  ctx.strokeStyle = cssVar('--line');
  ctx.fillStyle = cssVar('--line');
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  stats.forEach((m, i) => {
    const px = left + step * i + step / 2;
    i ? ctx.lineTo(px, y(m.cum)) : ctx.moveTo(px, y(m.cum));
  });
  ctx.stroke();
  stats.forEach((m, i) => {
    ctx.beginPath();
    ctx.arc(left + step * i + step / 2, y(m.cum), 3, 0, Math.PI * 2);
    ctx.fill();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  if (h < 1) return;
  r = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function compact(v) {
  const a = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (a >= 1e6) return sign + '₺' + (a / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' Mn';
  if (a >= 1e3) return sign + '₺' + (a / 1e3).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' B';
  return sign + '₺' + Math.round(a);
}

function chartHover(ev) {
  const canvas = $('#chart');
  const tip = $('#chartTip');
  const rect = canvas.getBoundingClientRect();
  const x = ev.clientX - rect.left;
  const bar = chartBars.find((b) => x >= b.x && x < b.x + b.w);
  if (!bar) { tip.hidden = true; return; }
  tip.hidden = false;
  tip.innerHTML = `<b>${MONTHS[bar.i]}</b> · Net ${fmtShort(bar.m.net)} · Kümülatif ${fmtShort(bar.m.cum)}`;
  tip.style.left = (canvas.offsetLeft + bar.x + bar.w / 2) + 'px';
  tip.style.top = (canvas.offsetTop + ev.clientY - rect.top) + 'px';
}

/* ---------- Olaylar ---------- */
function defaultDate() {
  const now = new Date();
  if (currentYear === now.getFullYear()) return toISODate(now);
  return `${currentYear}-01-01`;
}

function toISODate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function flash(msg, isError = false) {
  const el = $('#formMsg');
  el.textContent = msg;
  el.style.color = isError ? 'var(--out)' : 'var(--in)';
  clearTimeout(flash.t);
  flash.t = setTimeout(() => { el.textContent = ''; }, 2500);
}

function resetForm() {
  editingId = null;
  $('#entryForm').reset();
  $('#date').value = defaultDate();
  $('#entryTitle').textContent = 'Yeni Kayıt';
  $('#entryForm button[type=submit]').textContent = 'Ekle';
}

function setYear(y) {
  currentYear = y;
  $('#monthFilter').value = '';
  $('#categoryFilter').value = '';
  resetForm();
  render();
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function bindEvents() {
  $('#goalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Number($('#goalInput').value);
    if (v > 0) state.goals[currentYear] = Math.round(v * 100) / 100;
    else delete state.goals[currentYear];
    save();
    render();
  });

  $('#entryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Math.round(Number($('#amount').value) * 100) / 100;
    const date = $('#date').value;
    if (!(amount > 0)) return flash('Lütfen geçerli bir tutar girin.', true);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return flash('Lütfen bir tarih seçin.', true);

    const entry = {
      id: editingId || uid(),
      type: document.querySelector('input[name=type]:checked').value,
      amount,
      date,
      category: $('#category').value,
      note: $('#note').value.trim(),
    };
    if (editingId) {
      state.entries = state.entries.map((x) => (x.id === editingId ? entry : x));
    } else {
      state.entries.push(entry);
    }
    save();
    const entryYear = Number(date.slice(0, 4));
    const wasEditing = !!editingId;
    if (entryYear !== currentYear) currentYear = entryYear;
    resetForm();
    render();
    flash(wasEditing ? 'Kayıt güncellendi.' : 'Kayıt eklendi.');
    $('#amount').focus();
  });

  $('#entries').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.closest('.entry').dataset.id;
    const entry = state.entries.find((x) => x.id === id);
    if (!entry) return;
    if (btn.dataset.action === 'delete') {
      if (!confirm(`${fmt(entry.amount)} tutarındaki kayıt silinsin mi?`)) return;
      state.entries = state.entries.filter((x) => x.id !== id);
      if (editingId === id) resetForm();
      save();
      render();
    } else {
      editingId = id;
      document.querySelector(`input[name=type][value=${entry.type}]`).checked = true;
      $('#amount').value = entry.amount;
      $('#date').value = entry.date;
      if (![...$('#category').options].some((o) => o.value === entry.category)) {
        $('#category').add(new Option(entry.category));
      }
      $('#category').value = entry.category;
      $('#note').value = entry.note;
      $('#entryTitle').textContent = 'Kaydı Düzenle';
      $('#entryForm button[type=submit]').textContent = 'Güncelle';
      $('#entryForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('#amount').focus();
    }
  });

  ['#search', '#monthFilter', '#categoryFilter'].forEach((s) =>
    $(s).addEventListener('input', renderEntries));

  $('#yearSelect').addEventListener('change', (e) => setYear(Number(e.target.value)));
  $('#prevYear').addEventListener('click', () => setYear(currentYear - 1));
  $('#nextYear').addEventListener('click', () => setYear(currentYear + 1));

  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (_) { /* yoksay */ }
    drawChart();
  });

  $('#exportJson').addEventListener('click', () => {
    download(`birikim-yedek-${toISODate(new Date())}.json`, JSON.stringify(state, null, 2), 'application/json');
  });

  $('#exportCsv').addEventListener('click', () => {
    const rows = [['Tarih', 'Tür', 'Kategori', 'Açıklama', 'Tutar']];
    yearEntries().slice().reverse().forEach((e) => rows.push([
      e.date, e.type === 'in' ? 'Giriş' : 'Çıkış', e.category, e.note,
      (e.type === 'in' ? e.amount : -e.amount).toFixed(2).replace('.', ','),
    ]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    download(`birikim-${currentYear}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
  });

  $('#importJson').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = normalize(JSON.parse(await file.text()));
      if (!confirm(`${data.entries.length} kayıt içeren yedek yüklensin mi? Mevcut veriler bu yedekle değiştirilecek.`)) return;
      state = data;
      save();
      render();
    } catch (err) {
      alert('Dosya okunamadı: geçerli bir yedek dosyası değil.');
    }
  });

  $('#clearYear').addEventListener('click', () => {
    const n = yearEntries().length;
    if (!confirm(`${currentYear} yılına ait ${n} kayıt ve yıllık hedef silinsin mi? Bu işlem geri alınamaz.`)) return;
    state.entries = state.entries.filter((x) => !x.date.startsWith(currentYear + '-'));
    delete state.goals[currentYear];
    save();
    render();
  });

  const canvas = $('#chart');
  canvas.addEventListener('mousemove', chartHover);
  canvas.addEventListener('mouseleave', () => { $('#chartTip').hidden = true; });

  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(drawChart, 100);
  });

  // Başka sekmede yapılan değişiklikleri yansıt
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) { state = load(); render(); }
  });
}

/* ---------- Başlat ---------- */
(function init() {
  let theme = null;
  try { theme = localStorage.getItem(THEME_KEY); } catch (_) { /* yoksay */ }
  if (!theme) theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;

  bindEvents();
  resetForm();
  render();
})();
