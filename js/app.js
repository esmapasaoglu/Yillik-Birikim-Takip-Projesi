/* Yıllık Birikim Takip — bağımlılıksız, tarayıcıda çalışan birikim takip uygulaması */
(() => {
  'use strict';

  const STORAGE_KEY = 'yillik-birikim-takip:v1';
  const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const MONTHS_LONG = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const CATEGORIES = {
    income: ['💼 Maaş', '🧑‍💻 Serbest Çalışma', '📈 Yatırım Getirisi', '🎁 Hediye / Prim', '➕ Diğer Gelir'],
    expense: ['🏠 Kira / Aidat', '🛒 Market', '🍽️ Yeme-İçme', '🚌 Ulaşım', '⚡ Faturalar', '🎬 Eğlence', '👕 Giyim', '💊 Sağlık', '📚 Eğitim', '➖ Diğer Gider']
  };
  const PALETTE = ['#5b5bf0', '#12b886', '#f0506e', '#f59f00', '#22b8cf', '#be4bdb', '#fd7e14', '#40c057', '#748ffc', '#868e96'];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const fmtShort = (n) => {
    const a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' Mn';
    if (a >= 1e3) return (n / 1e3).toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' B';
    return String(Math.round(n));
  };
  const money = (n) => fmt.format(n);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayISO = () => new Date().toISOString().slice(0, 10);

  /* ---------- Durum ---------- */
  const defaultState = () => ({ year: new Date().getFullYear(), goals: {}, transactions: [], jars: [], theme: null });
  let state = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (raw && Array.isArray(raw.transactions)) return { ...defaultState(), ...raw };
    } catch (_) { /* bozuk veri: sıfırdan başla */ }
    return defaultState();
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  /* ---------- Hesaplamalar ---------- */
  const yearTx = () => state.transactions.filter((t) => t.date.startsWith(String(state.year)));

  function monthlyTotals() {
    const months = MONTHS.map(() => ({ income: 0, expense: 0 }));
    for (const t of yearTx()) months[Number(t.date.slice(5, 7)) - 1][t.type] += t.amount;
    let cum = 0;
    return months.map((m) => ({ ...m, net: m.income - m.expense, cum: (cum += m.income - m.expense) }));
  }

  function totals() {
    let income = 0, expense = 0;
    for (const t of yearTx()) t.type === 'income' ? (income += t.amount) : (expense += t.amount);
    return { income, expense, saving: income - expense, rate: income ? ((income - expense) / income) * 100 : 0 };
  }

  /* ---------- Render ---------- */
  function render() {
    $('#yearLabel').textContent = state.year;
    renderKpis();
    renderGoal();
    renderMonthlyChart();
    renderDonut();
    renderJars();
    renderTable();
  }

  function animateNumber(el, to, formatter) {
    const first = el.dataset.val === undefined;
    const from = Number(el.dataset.val || 0);
    el.dataset.val = to;
    const token = (el._anim = (el._anim || 0) + 1);
    const finish = () => { if (el._anim === token) el.textContent = formatter(to); };
    if (first || from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    const start = performance.now(), dur = 700;
    const step = (now) => {
      if (el._anim !== token) return;
      const p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = formatter(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(finish, dur + 50); // rAF durursa (arka plan sekmesi) son değeri garanti et
  }

  function renderKpis() {
    const t = totals();
    animateNumber($('#kpiIncome'), t.income, money);
    animateNumber($('#kpiExpense'), t.expense, money);
    animateNumber($('#kpiSaving'), t.saving, money);
    animateNumber($('#kpiRate'), t.rate, (v) => '%' + v.toLocaleString('tr-TR', { maximumFractionDigits: 1 }));
    $('#kpiSaving').style.color = t.saving < 0 ? 'var(--expense)' : '';
  }

  function renderGoal() {
    const goal = state.goals[state.year] || 0;
    const { saving } = totals();
    const pct = goal > 0 ? Math.max(0, Math.min(100, (saving / goal) * 100)) : 0;
    const C = 2 * Math.PI * 52;
    $('#ringFg').style.strokeDashoffset = C * (1 - pct / 100);
    animateNumber($('#goalPct'), pct, (v) => '%' + Math.round(v));
    $('#goalTarget').textContent = goal ? money(goal) : '—';
    const remain = Math.max(0, goal - saving);
    $('#goalRemain').textContent = goal ? money(remain) : '—';

    const now = new Date();
    const curYear = now.getFullYear();
    const monthsLeft = state.year > curYear ? 12 : state.year < curYear ? 0 : 12 - now.getMonth();
    $('#goalMonthly').textContent = goal && monthsLeft ? money(remain / monthsLeft) : '—';

    const ins = $('#goalInsight');
    ins.className = 'insight';
    if (!goal) {
      ins.textContent = 'Bu yıl için bir birikim hedefi belirle; ilerlemeni ve aylık gereken tutarı otomatik hesaplayalım.';
      return;
    }
    if (saving >= goal) { ins.classList.add('good'); ins.textContent = '🎉 Tebrikler! Yıllık hedefine ulaştın.'; return; }
    const monthly = monthlyTotals();
    const elapsed = state.year === curYear ? now.getMonth() + 1 : state.year < curYear ? 12 : 0;
    if (!elapsed) { ins.textContent = 'Yıl henüz başlamadı. Hedefe ulaşmak için ayda ' + money(goal / 12) + ' biriktirmen yeterli.'; return; }
    const avg = monthly.slice(0, elapsed).reduce((s, m) => s + m.net, 0) / elapsed;
    const projected = saving + avg * (12 - elapsed);
    if (projected >= goal) {
      ins.classList.add('good');
      ins.textContent = `📈 Bu hızla (ayda ort. ${money(avg)}) yıl sonunda ${money(projected)} biriktirip hedefini aşacaksın.`;
    } else {
      ins.classList.add('warn');
      ins.textContent = `⚠️ Mevcut hızla yıl sonu tahmini ${money(Math.max(0, projected))}. Hedef için ayda ${money(monthsLeft ? remain / monthsLeft : remain)} biriktirmelisin.`;
    }
  }

  function renderMonthlyChart() {
    const box = $('#monthlyChart');
    const data = monthlyTotals();
    const W = Math.max(box.clientWidth, 320), H = box.clientHeight || 300;
    const pad = { t: 14, r: 12, b: 26, l: 48 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const vals = data.flatMap((d) => [d.income, d.expense, d.cum]);
    let max = Math.max(1, ...vals), min = Math.min(0, ...data.map((d) => d.cum));
    const niceStep = (range) => { const raw = range / 4, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw); };
    const step = niceStep(max - min);
    max = Math.ceil(max / step) * step; min = Math.floor(min / step) * step;
    const y = (v) => pad.t + ih - ((v - min) / (max - min)) * ih;
    const bw = iw / 12, barW = Math.min(16, bw * 0.28);

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Aylık gelir, gider ve kümülatif birikim grafiği"><g class="grid">`;
    for (let v = min; v <= max + 1e-9; v += step) svg += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/>`;
    svg += `</g><g class="axis">`;
    for (let v = min; v <= max + 1e-9; v += step) svg += `<text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${fmtShort(v)}</text>`;
    data.forEach((_, i) => { svg += `<text x="${pad.l + bw * i + bw / 2}" y="${H - 6}" text-anchor="middle">${MONTHS[i]}</text>`; });
    svg += `</g><g>`;
    data.forEach((d, i) => {
      const cx = pad.l + bw * i + bw / 2;
      const y0 = y(0);
      svg += `<rect class="bar" data-i="${i}" x="${cx - barW - 1.5}" y="${y(d.income)}" width="${barW}" height="${Math.max(0, y0 - y(d.income))}" rx="4" fill="var(--income)"/>`;
      svg += `<rect class="bar" data-i="${i}" x="${cx + 1.5}" y="${y(d.expense)}" width="${barW}" height="${Math.max(0, y0 - y(d.expense))}" rx="4" fill="var(--expense)"/>`;
    });
    const pts = data.map((d, i) => [pad.l + bw * i + bw / 2, y(d.cum)]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    svg += `</g><path class="area" d="${path} L${pts[11][0]} ${y(0)} L${pts[0][0]} ${y(0)} Z"/><path class="line" d="${path}"/>`;
    pts.forEach((p, i) => { svg += `<circle class="pt" r="3.5" cx="${p[0]}" cy="${p[1]}" data-i="${i}"/>`; });
    // görünmez hover alanları
    data.forEach((_, i) => { svg += `<rect data-i="${i}" class="hit" x="${pad.l + bw * i}" y="${pad.t}" width="${bw}" height="${ih}" fill="transparent"/>`; });
    svg += `</svg><div class="tooltip" id="chartTip"></div>`;
    box.innerHTML = svg;

    const tip = $('#chartTip', box);
    $$('.hit', box).forEach((r) => {
      r.addEventListener('mousemove', () => {
        const i = Number(r.dataset.i), d = data[i];
        tip.innerHTML = `<strong>${MONTHS_LONG[i]} ${state.year}</strong><br>Gelir: ${money(d.income)}<br>Gider: ${money(d.expense)}<br>Net: ${money(d.net)}<br>Birikim: ${money(d.cum)}`;
        const scale = box.clientWidth / W;
        tip.style.left = (pad.l + bw * i + bw / 2) * scale + 'px';
        tip.style.top = Math.min(y(d.income), y(d.cum), y(d.expense)) * scale + 'px';
        tip.classList.add('show');
      });
      r.addEventListener('mouseleave', () => tip.classList.remove('show'));
    });
  }

  function renderDonut() {
    const box = $('#donut');
    const byCat = {};
    for (const t of yearTx()) if (t.type === 'expense') byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    let entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    if (entries.length > 6) {
      const rest = entries.slice(5).reduce((s, e) => s + e[1], 0);
      entries = [...entries.slice(0, 5), ['… Diğer', rest]];
    }
    const total = entries.reduce((s, e) => s + e[1], 0);
    if (!total) { box.innerHTML = '<p class="empty">Henüz gider kaydı yok.</p>'; return; }

    const R = 60, r = 40, cx = 75, cy = 75;
    let a0 = -Math.PI / 2, segs = '';
    entries.forEach(([cat, val], i) => {
      const frac = val / total;
      const a1 = a0 + frac * Math.PI * 2 - (entries.length > 1 ? 0.02 : 0);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rad, ang) => `${cx + rad * Math.cos(ang)} ${cy + rad * Math.sin(ang)}`;
      const d = frac >= 0.9999
        ? `M${cx} ${cy - R} A${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R} L${cx - 0.01} ${cy - r} A${r} ${r} 0 1 0 ${cx} ${cy - r} Z`
        : `M${p(R, a0)} A${R} ${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r} ${r} 0 ${large} 0 ${p(r, a0)} Z`;
      segs += `<path class="seg" d="${d}" fill="${PALETTE[i % PALETTE.length]}"><title>${esc(cat)}: ${money(val)}</title></path>`;
      a0 += frac * Math.PI * 2;
    });
    const legend = entries.map(([cat, val], i) =>
      `<li><i style="background:${PALETTE[i % PALETTE.length]}"></i><span>${esc(cat)}</span><b>%${Math.round((val / total) * 100)}</b></li>`).join('');
    box.innerHTML = `<svg viewBox="0 0 150 150" role="img" aria-label="Gider kategorileri dağılımı">${segs}
      <text class="donut-center" x="75" y="76" text-anchor="middle">${fmtShort(total)} ₺</text>
      <text class="donut-sub" x="75" y="90" text-anchor="middle">toplam gider</text></svg>
      <ul class="donut-legend">${legend}</ul>`;
  }

  function renderJars() {
    const ul = $('#jarList');
    if (!state.jars.length) { ul.innerHTML = '<li class="empty">Tatil, araba, acil durum fonu… Hedeflerin için kumbara oluştur.</li>'; return; }
    ul.innerHTML = state.jars.map((j, i) => {
      const pct = j.target ? Math.min(100, (j.saved / j.target) * 100) : 0;
      const color = PALETTE[i % PALETTE.length];
      return `<li class="jar" data-id="${j.id}">
        <div class="jar-top"><strong>${esc(j.name)}</strong>
          <span class="jar-actions">
            <button class="icon-btn" data-jar="add" title="Para ekle" aria-label="Para ekle">＋</button>
            <button class="icon-btn" data-jar="edit" title="Düzenle" aria-label="Düzenle">✎</button>
            <button class="icon-btn" data-jar="del" title="Sil" aria-label="Sil">✕</button>
          </span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>
        <div class="jar-meta"><span>${money(j.saved)} / ${money(j.target)}</span><span>%${Math.round(pct)}${pct >= 100 ? ' 🎉' : ''}</span></div>
      </li>`;
    }).join('');
  }

  function renderTable() {
    const q = $('#search').value.trim().toLocaleLowerCase('tr');
    const m = $('#filterMonth').value, type = $('#filterType').value;
    const rows = yearTx()
      .filter((t) => (m === 'all' || Number(t.date.slice(5, 7)) - 1 === Number(m))
        && (type === 'all' || t.type === type)
        && (!q || (t.category + ' ' + (t.note || '')).toLocaleLowerCase('tr').includes(q)))
      .sort((a, b) => b.date.localeCompare(a.date));
    $('#txBody').innerHTML = rows.map((t) => {
      const [yy, mm, dd] = t.date.split('-');
      return `<tr data-id="${t.id}">
        <td>${dd}.${mm}.${yy}</td>
        <td><span class="chip">${esc(t.category)}</span></td>
        <td class="muted">${esc(t.note || '')}</td>
        <td class="num ${t.type === 'income' ? 'pos' : 'neg'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>
        <td class="actions"><button class="icon-btn" data-act="edit" title="Düzenle" aria-label="Düzenle">✎</button><button class="icon-btn" data-act="del" title="Sil" aria-label="Sil">🗑</button></td>
      </tr>`;
    }).join('');
    $('#txEmpty').hidden = rows.length > 0;
  }

  /* ---------- Form ---------- */
  const form = $('#txForm');
  function fillCategories(type, selected) {
    $('#categorySelect').innerHTML = CATEGORIES[type].map((c) => `<option${c === selected ? ' selected' : ''}>${c}</option>`).join('');
  }
  function resetForm() {
    form.reset();
    form.txid.value = '';
    const now = new Date();
    form.date.value = now.getFullYear() === state.year ? todayISO() : `${state.year}-01-01`;
    fillCategories('income');
    $('#formTitle').textContent = '➕ Yeni İşlem';
    $('#submitBtn').textContent = 'Ekle';
    $('#cancelEdit').hidden = true;
  }
  $$('input[name="type"]', form).forEach((r) => r.addEventListener('change', () => fillCategories(r.value)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const tx = { id: data.txid || uid(), type: data.type, amount: Math.round(Number(data.amount) * 100) / 100, category: data.category, date: data.date, note: data.note.trim() };
    if (!(tx.amount > 0)) return toast('Geçerli bir tutar gir.');
    const idx = state.transactions.findIndex((t) => t.id === tx.id);
    if (idx >= 0) state.transactions[idx] = tx; else state.transactions.push(tx);
    const y = Number(tx.date.slice(0, 4));
    if (y !== state.year) state.year = y;
    save(); resetForm(); render();
    toast(idx >= 0 ? 'İşlem güncellendi ✓' : `${tx.type === 'income' ? 'Gelir' : 'Gider'} eklendi ✓`);
  });
  $('#cancelEdit').addEventListener('click', resetForm);

  $('#txBody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]'); if (!btn) return;
    const id = btn.closest('tr').dataset.id;
    const tx = state.transactions.find((t) => t.id === id);
    if (btn.dataset.act === 'del') {
      state.transactions = state.transactions.filter((t) => t.id !== id);
      save(); render();
      toast('İşlem silindi', () => { state.transactions.push(tx); save(); render(); });
    } else {
      form.querySelector(`input[name="type"][value="${tx.type}"]`).checked = true;
      fillCategories(tx.type, tx.category);
      form.amount.value = tx.amount; form.date.value = tx.date; form.note.value = tx.note || ''; form.txid.value = tx.id;
      $('#formTitle').textContent = '✎ İşlemi Düzenle';
      $('#submitBtn').textContent = 'Kaydet';
      $('#cancelEdit').hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      form.amount.focus();
    }
  });

  ['input', 'change'].forEach((ev) => {
    $('#search').addEventListener(ev, renderTable);
    $('#filterMonth').addEventListener(ev, renderTable);
    $('#filterType').addEventListener(ev, renderTable);
  });
  $('#filterMonth').innerHTML = '<option value="all">Tüm aylar</option>' + MONTHS_LONG.map((m, i) => `<option value="${i}">${m}</option>`).join('');

  /* ---------- Modal yardımcı ---------- */
  function ask(title, fields) {
    return new Promise((resolve) => {
      const dlg = $('#modal');
      $('#modalTitle').textContent = title;
      $('#modalFields').innerHTML = fields.map((f) =>
        `<label class="field"><span>${f.label}</span><input name="${f.name}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" ${f.type === 'number' ? (f.negative ? 'step="0.01"' : 'min="0" step="0.01"') : ''} required /></label>`).join('');
      const formEl = $('#modalForm');
      const done = (value) => {
        formEl.removeEventListener('submit', onSubmit);
        dlg.removeEventListener('cancel', onCancel);
        if (dlg.open) dlg.close();
        resolve(value);
      };
      function onSubmit(e) {
        e.preventDefault();
        done(e.submitter?.value === 'ok' ? Object.fromEntries(new FormData(formEl)) : null);
      }
      function onCancel(e) { e.preventDefault(); done(null); }
      formEl.addEventListener('submit', onSubmit);
      dlg.addEventListener('cancel', onCancel);
      dlg.showModal();
      dlg.querySelector('input')?.select();
    });
  }

  $('#editGoalBtn').addEventListener('click', async () => {
    const r = await ask(`${state.year} birikim hedefi`, [{ name: 'goal', label: 'Hedef tutar (₺)', type: 'number', value: state.goals[state.year] || '' }]);
    if (!r) return;
    state.goals[state.year] = Math.max(0, Number(r.goal) || 0);
    save(); renderGoal(); toast('Hedef kaydedildi 🎯');
  });

  $('#addJarBtn').addEventListener('click', async () => {
    const r = await ask('Yeni kumbara', [
      { name: 'name', label: 'Ad', value: '' },
      { name: 'target', label: 'Hedef (₺)', type: 'number' },
      { name: 'saved', label: 'Şu ana kadar biriken (₺)', type: 'number', value: 0 }
    ]);
    if (!r || !r.name.trim()) return;
    state.jars.push({ id: uid(), name: r.name.trim(), target: Number(r.target) || 0, saved: Number(r.saved) || 0 });
    save(); renderJars(); toast('Kumbara oluşturuldu 🐷');
  });

  $('#jarList').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-jar]'); if (!btn) return;
    const jar = state.jars.find((j) => j.id === btn.closest('.jar').dataset.id);
    if (btn.dataset.jar === 'del') {
      state.jars = state.jars.filter((j) => j !== jar); save(); renderJars();
      toast('Kumbara silindi', () => { state.jars.push(jar); save(); renderJars(); });
    } else if (btn.dataset.jar === 'add') {
      const r = await ask(`${jar.name} — para ekle`, [{ name: 'amt', label: 'Tutar (₺, çekmek için eksi gir)', type: 'number', negative: true }]);
      if (!r) return;
      jar.saved = Math.max(0, jar.saved + (Number(r.amt) || 0)); save(); renderJars();
      if (jar.saved >= jar.target && jar.target) toast(`🎉 "${jar.name}" hedefine ulaştı!`);
    } else {
      const r = await ask('Kumbarayı düzenle', [
        { name: 'name', label: 'Ad', value: jar.name },
        { name: 'target', label: 'Hedef (₺)', type: 'number', value: jar.target },
        { name: 'saved', label: 'Biriken (₺)', type: 'number', value: jar.saved }
      ]);
      if (!r) return;
      Object.assign(jar, { name: r.name.trim() || jar.name, target: Number(r.target) || 0, saved: Number(r.saved) || 0 });
      save(); renderJars();
    }
  });

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, undo) {
    const el = $('#toast');
    el.innerHTML = esc(msg) + (undo ? ' <button class="link" style="color:inherit;margin-left:.5rem">Geri al</button>' : '');
    el.style.pointerEvents = undo ? 'auto' : 'none';
    if (undo) el.querySelector('button').onclick = () => { undo(); el.classList.remove('show'); };
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), undo ? 5000 : 2400);
  }

  /* ---------- Yıl, tema, menü ---------- */
  $('#prevYear').addEventListener('click', () => { state.year--; save(); resetForm(); render(); });
  $('#nextYear').addEventListener('click', () => { state.year++; save(); resetForm(); render(); });

  function applyTheme() {
    const dark = state.theme ? state.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#themeBtn').textContent = dark ? '☀️' : '🌙';
  }
  $('#themeBtn').addEventListener('click', () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
  });

  const menuBtn = $('#menuBtn'), menuList = $('#menuList');
  menuBtn.addEventListener('click', (e) => { e.stopPropagation(); menuList.hidden = !menuList.hidden; menuBtn.setAttribute('aria-expanded', String(!menuList.hidden)); });
  document.addEventListener('click', () => { menuList.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); });

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  menuList.addEventListener('click', (e) => {
    const action = e.target.closest('button')?.dataset.action; if (!action) return;
    if (action === 'export-json') download(`birikim-yedek-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json');
    if (action === 'import-json') $('#importFile').click();
    if (action === 'export-csv') {
      const head = 'Tarih;Tür;Kategori;Not;Tutar';
      const lines = [...state.transactions].sort((a, b) => a.date.localeCompare(b.date))
        .map((t) => [t.date, t.type === 'income' ? 'Gelir' : 'Gider', t.category, (t.note || '').replace(/;/g, ','), String(t.amount).replace('.', ',')].join(';'));
      download(`birikim-islemler-${todayISO()}.csv`, '\uFEFF' + [head, ...lines].join('\n'), 'text/csv;charset=utf-8');
    }
    if (action === 'reset' && confirm('Tüm işlemler, hedefler ve kumbaralar silinecek. Emin misin?')) {
      const theme = state.theme; state = { ...defaultState(), theme }; save(); resetForm(); render(); toast('Tüm veriler silindi');
    }
  });

  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.transactions)) throw new Error();
      state = { ...defaultState(), ...data }; save(); applyTheme(); resetForm(); render(); toast('Yedek yüklendi ✓');
    } catch (_) { toast('Dosya okunamadı — geçerli bir yedek değil.'); }
    e.target.value = '';
  });

  /* ---------- Örnek veri ---------- */
  function seedDemo(silent) {
    const y = state.year;
    const now = new Date();
    const lastMonth = y === now.getFullYear() ? now.getMonth() : 11;
    let seed = y * 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const tx = [];
    const add = (type, category, amount, m, d, note = '') =>
      tx.push({ id: uid(), type, category, amount: Math.round(amount), date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, note });
    for (let m = 0; m <= lastMonth; m++) {
      const raise = m >= 6 ? 1.25 : 1;
      add('income', '💼 Maaş', 42000 * raise, m, 1, 'Aylık maaş');
      if (rnd() > 0.45) add('income', '🧑‍💻 Serbest Çalışma', 4000 + rnd() * 9000, m, 12, 'Proje ödemesi');
      if (m % 3 === 2) add('income', '📈 Yatırım Getirisi', 1500 + rnd() * 2500, m, 25, 'Fon getirisi');
      add('expense', '🏠 Kira / Aidat', 15000 * raise, m, 3, 'Kira');
      add('expense', '🛒 Market', 5200 + rnd() * 2600, m, 8);
      add('expense', '⚡ Faturalar', 1800 + rnd() * 1400, m, 15, 'Elektrik, su, internet');
      add('expense', '🍽️ Yeme-İçme', 2200 + rnd() * 2800, m, 18);
      add('expense', '🚌 Ulaşım', 1300 + rnd() * 700, m, 10);
      if (rnd() > 0.5) add('expense', '🎬 Eğlence', 900 + rnd() * 2200, m, 22, 'Sinema / konser');
      if (rnd() > 0.65) add('expense', '👕 Giyim', 1500 + rnd() * 3500, m, 20);
      if (m === 6) add('expense', '➖ Diğer Gider', 18000, m, 14, 'Yaz tatili');
    }
    state.transactions = state.transactions.filter((t) => !t.date.startsWith(String(y))).concat(tx);
    state.goals[y] = state.goals[y] || 250000;
    if (!state.jars.length) {
      state.jars = [
        { id: uid(), name: '🏖️ Yaz Tatili', target: 40000, saved: 31500 },
        { id: uid(), name: '🚗 Araba Peşinatı', target: 250000, saved: 96000 },
        { id: uid(), name: '🛟 Acil Durum Fonu', target: 75000, saved: 75000 }
      ];
    }
    save(); resetForm(); render();
    if (silent !== true) toast('Örnek veriler yüklendi ✨');
  }
  $('#demoBtn').addEventListener('click', () => {
    if (yearTx().length && !confirm(`${state.year} yılındaki mevcut işlemler örnek verilerle değiştirilecek. Devam edilsin mi?`)) return;
    seedDemo();
  });
  $('#demoInline').addEventListener('click', seedDemo);

  /* ---------- Başlat ---------- */
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderMonthlyChart, 120); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  // URL ile hızlı deneme: index.html#demo  ·  index.html#demo&theme=dark
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has('theme')) state.theme = hash.get('theme') === 'dark' ? 'dark' : 'light';
  applyTheme();
  resetForm();
  if (hash.has('demo') && !yearTx().length) seedDemo(true); else render();
})();
