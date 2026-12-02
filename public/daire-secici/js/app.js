/* ECE Prestige Konutları — Daire Seçici (demo). Vanilla JS, bağımlılık yok. */
(function () {
'use strict';
const D = window.ECE_DATA, C = window.ECE_CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STATUS = {
  available: { label: 'Boş', color: '#4fae7b' },
  reserved:  { label: 'Rezerve', color: '#e2a533' },
  sold:      { label: 'Satıldı', color: '#d9534f' }
};
const STATUS_KEYS = Object.keys(STATUS);
const FACING = { street_a: 'Üst yol', street_b: 'Alt yol', end_west: 'Batı uç', end_east: 'Doğu uç', ground: 'Zemin kat' };

/* ---------- veri + yönetici değişiklikleri ---------- */
const base = D.units.map(u => Object.assign({}, u));
let overrides = {};
try { overrides = JSON.parse(localStorage.getItem(C.storageKey) || '{}').overrides || {}; } catch (e) { overrides = {}; }
let units = [];
function applyOverrides() {
  units = base.map(u => {
    const o = overrides[u.id]; const r = Object.assign({}, u);
    if (o) { if (STATUS[o.status]) r.status = o.status; if (Number.isFinite(o.price) && o.price > 0) r.price = o.price; r.edited = true; }
    return r;
  });
}
function saveOverrides() {
  try { localStorage.setItem(C.storageKey, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), overrides })); } catch (e) {}
}
applyOverrides();
const flats = () => units.filter(u => u.kind === 'daire');
const byId = id => units.find(u => u.id === id);

/* ---------- biçimlendirme ---------- */
const nf = new Intl.NumberFormat('tr-TR');
const fmtTL = n => '₺' + nf.format(Math.round(n));
const fmtM = n => '₺' + (n / 1e6).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' M';
const fmtM2 = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (a, b) => b ? (100 * a / b).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + '%' : '—';
const unitName = u => u.kind === 'dukkan' ? 'Dükkan ' + u.no : 'Kat ' + u.floor + ' · Daire ' + u.no;
const floorName = f => f === 0 ? 'Zemin' : f + '. kat';

/* ---------- durum ---------- */
const S = {
  view: 'facade', sel: null, admin: false, planFloor: 3,
  f: null, reportScope: 'all', reportShops: false, sort: { key: 'floor', dir: 1 }
};
const bounds = {
  m2: [Math.floor(Math.min(...flats().map(u => u.m2))), Math.ceil(Math.max(...flats().map(u => u.m2)))],
  price: [Math.floor(Math.min(...units.map(u => u.price)) / 1e5) * 1e5, Math.ceil(Math.max(...units.map(u => u.price)) / 1e5) * 1e5]
};
function resetFilters() {
  S.f = { floors: new Set(), facing: new Set(), rooms: 'all', status: new Set(STATUS_KEYS),
    m2: [bounds.m2[0], bounds.m2[1]], price: [bounds.price[0], bounds.price[1]] };
}
resetFilters();
function activeFilterCount() {
  const f = S.f; let n = 0;
  if (f.floors.size) n++; if (f.facing.size) n++; if (f.rooms !== 'all') n++;
  if (f.status.size !== 3) n++;
  if (f.m2[0] > bounds.m2[0] || f.m2[1] < bounds.m2[1]) n++;
  if (f.price[0] > bounds.price[0] || f.price[1] < bounds.price[1]) n++;
  return n;
}
function matches(u) {
  const f = S.f;
  if (f.floors.size && !f.floors.has(u.floor)) return false;
  if (f.facing.size && !f.facing.has(u.facing)) return false;
  if (f.rooms !== 'all' && String(u.tip) !== f.rooms) return false;
  if (!f.status.has(u.status)) return false;
  if (u.kind === 'daire' && (u.m2 < f.m2[0] - 1e-9 || u.m2 > f.m2[1] + 1e-9)) return false;
  if (u.price < f.price[0] || u.price > f.price[1]) return false;
  return true;
}

/* ---------- filtre paneli ---------- */
function renderFilters() {
  const f = S.f;
  const floors = [0, 6, 5, 4, 3, 2, 1];
  const tips = Array.from(new Set(units.map(u => u.tip)));
  $('#filters').innerHTML = `
  <div class="filters__head"><h2>Filtreler</h2><button class="link" id="fClear">Temizle</button></div>
  <div class="fg"><div class="fg__t">Kat</div><div class="chips" data-f="floors">
    ${floors.map(n => `<button class="chip ${f.floors.has(n) ? 'is-on' : ''}" data-v="${n}">${n === 0 ? 'Zemin' : n}</button>`).join('')}</div></div>
  <div class="fg"><div class="fg__t">Durum</div><div class="chips" data-f="status">
    ${STATUS_KEYS.map(k => `<button class="chip chip--st ${f.status.has(k) ? 'is-on' : ''}" data-v="${k}" style="--c:${STATUS[k].color}"><i></i>${STATUS[k].label}</button>`).join('')}</div></div>
  <div class="fg"><div class="fg__t">Oda sayısı / tip</div><select id="fRooms">
    <option value="all">Tümü</option>${tips.map(t => `<option value="${esc(t)}" ${f.rooms === String(t) ? 'selected' : ''}>${t === '2+1' ? '2+1 (3 oda)' : esc(t)}</option>`).join('')}</select></div>
  <div class="fg"><div class="fg__t">Yön / cephe</div><div class="chips" data-f="facing">
    ${['street_a', 'street_b', 'end_west', 'end_east'].map(k => `<button class="chip ${f.facing.has(k) ? 'is-on' : ''}" data-v="${k}">${FACING[k]}</button>`).join('')}</div></div>
  <div class="fg"><div class="fg__t">Brüt m² <b id="m2Lbl"></b></div>
    <div class="rng"><input type="range" id="m2Min" min="${bounds.m2[0]}" max="${bounds.m2[1]}" step="0.05" value="${f.m2[0]}" aria-label="En az m²">
    <input type="range" id="m2Max" min="${bounds.m2[0]}" max="${bounds.m2[1]}" step="0.05" value="${f.m2[1]}" aria-label="En çok m²"></div></div>
  <div class="fg"><div class="fg__t">Fiyat <b id="prLbl"></b></div>
    <div class="rng"><input type="range" id="prMin" min="${bounds.price[0]}" max="${bounds.price[1]}" step="50000" value="${f.price[0]}" aria-label="En düşük fiyat">
    <input type="range" id="prMax" min="${bounds.price[0]}" max="${bounds.price[1]}" step="50000" value="${f.price[1]}" aria-label="En yüksek fiyat"></div></div>
  <p class="fnote">Fiyatlar ve durumlar <b>örnek veridir</b>.</p>`;
  updateRangeLabels();
}
function updateRangeLabels() {
  const f = S.f;
  const a = $('#m2Lbl'), b = $('#prLbl');
  if (a) a.textContent = fmtM2(f.m2[0]) + ' – ' + fmtM2(f.m2[1]) + ' m²';
  if (b) b.textContent = fmtM(f.price[0]) + ' – ' + fmtM(f.price[1]);
}
function bindFilters() {
  const root = $('#filters');
  root.addEventListener('click', e => {
    const chip = e.target.closest('.chip'); const f = S.f;
    if (chip) {
      const key = chip.parentElement.dataset.f; let v = chip.dataset.v;
      if (key === 'floors') v = +v;
      const set = f[key];
      if (key === 'status') { if (set.has(v)) { if (set.size > 1) set.delete(v); } else set.add(v); }
      else { set.has(v) ? set.delete(v) : set.add(v); }
      chip.classList.toggle('is-on', set.has(v)); refresh(false); return;
    }
    if (e.target.id === 'fClear') { resetFilters(); renderFilters(); refresh(false); }
  });
  root.addEventListener('input', e => {
    const f = S.f, id = e.target.id;
    if (id === 'fRooms') f.rooms = e.target.value;
    else if (id === 'm2Min') { f.m2[0] = Math.min(+e.target.value, f.m2[1]); e.target.value = f.m2[0]; }
    else if (id === 'm2Max') { f.m2[1] = Math.max(+e.target.value, f.m2[0]); e.target.value = f.m2[1]; }
    else if (id === 'prMin') { f.price[0] = Math.min(+e.target.value, f.price[1]); e.target.value = f.price[0]; }
    else if (id === 'prMax') { f.price[1] = Math.max(+e.target.value, f.price[0]); e.target.value = f.price[1]; }
    else return;
    updateRangeLabels(); refresh(false);
  });
}

/* ---------- görünümler ---------- */
function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
function quadPt(q, u, v) { const t = lerp(q.TL, q.TR, u), b = lerp(q.BL, q.BR, u); return lerp(t, b, v); }
function polyStr(q, u0, u1, v0, v1) {
  return [quadPt(q, u0, v0), quadPt(q, u1, v0), quadPt(q, u1, v1), quadPt(q, u0, v1)].map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
}
function facadeZones() {
  const z = []; const rowH = (1 - C.parapet) / 6;
  C.faces.forEach(face => {
    const cuts = [0].concat(face.splits, [1]);
    face.units.forEach((no, i) => {
      for (let fl = 6; fl >= 1; fl--) {
        const v0 = C.parapet + (6 - fl) * rowH, v1 = v0 + rowH;
        z.push({ id: fl + '-' + no, pts: polyStr(face.quad, cuts[i], cuts[i + 1], v0, v1) });
      }
    });
  });
  const sb = C.shopsBand, shops = sb.order.map(id => byId(id));
  const tot = shops.reduce((s, u) => s + u.m2, 0); let acc = 0;
  shops.forEach(u => { const u0 = acc / tot; acc += u.m2; z.push({ id: u.id, pts: polyStr(sb.quad, u0, acc / tot, 0, 1) }); });
  return z;
}
let ZONES = null;
function viewFacade() {
  ZONES = ZONES || facadeZones();
  const [W, H] = C.facadeViewBox;
  const polys = ZONES.map((z, zi) => {
    const u = byId(z.id); if (!u) return '';
    const m = matches(u);
    return `<polygon class="zone ${m ? '' : 'is-dim'} ${S.sel === u.id ? 'is-sel' : ''}" data-id="${u.id}" points="${z.pts}" style="--c:${STATUS[u.status].color};--i:${zi}" tabindex="${m ? 0 : -1}" role="button" aria-label="${esc(unitName(u))}, ${STATUS[u.status].label}"/>`;
  }).join('');
  const hidden = units.filter(u => u.kind === 'daire' && !ZONES.some(z => z.id === u.id));
  const hiddenNos = Array.from(new Set(hidden.map(u => u.no))).sort();
  return `<div class="facade"><div class="facade__scroll"><div class="facade__in"><picture><source media="(max-width:700px)" srcset="${C.facadeImageSmall}"><img src="${C.facadeImage}" alt="ECE Prestige Konutları cephe görseli (yaz, gündüz)" draggable="false"></picture>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="facade__svg">${polys}</svg>
    <canvas class="fx" aria-hidden="true"></canvas></div></div>
    <div class="facade__vig"></div><div class="facade__sweep"></div><div class="facade__grain"></div>
    <div class="facade__lb facade__lb--t"></div><div class="facade__lb facade__lb--b"><span class="facade__lbt"></span></div>
    <button class="facade__reset" hidden>← Tüm cephe</button>
    <div class="facade__cap">Cephe: render CAM_F01 (yaz, gündüz)</div></div>
    <p class="hint">Bu açıdan <b>Daire 1, 2, 3</b> ve zemin kat dükkanları görünür. <b>Daire ${hiddenNos.join(', ')}</b> (arka cephe ve doğu uç) için <button class="link" data-goto="plan">Kat Planı</button> görünümünü kullanın.
    <span class="nv only-m" style="display:none">↔ Cepheyi yana kaydırarak gezebilirsiniz.</span><span class="nv">Bölge konumları yaklaşık (DOĞRULANMADI).</span></p>`;
}
const CELL = (u, extra = '') => {
  const m = matches(u);
  return `<button class="cell ${m ? '' : 'is-dim'} ${S.sel === u.id ? 'is-sel' : ''}" data-id="${u.id}" style="--c:${STATUS[u.status].color}" ${m ? '' : 'tabindex="-1"'} ${extra}>
    <span class="cell__n">${u.kind === 'dukkan' ? 'D' + u.no : 'Daire ' + u.no}</span>
    <span class="cell__m">${fmtM2(u.m2)} m²</span><span class="cell__p">${fmtM(u.price)}</span>
    <span class="cell__s"><i></i>${STATUS[u.status].label}</span></button>`;
};
function viewGrid() {
  const rows = [6, 5, 4, 3, 2, 1].map(fl => `<div class="grid__row"><div class="grid__fl">${fl}<small>. kat</small></div>
    ${[1, 2, 3, 4, 5, 6].map(no => CELL(byId(fl + '-' + no))).join('')}</div>`).join('');
  const shops = units.filter(u => u.kind === 'dukkan');
  return `<div class="grid">
    <div class="grid__row grid__head"><div></div>${[1, 2, 3, 4, 5, 6].map(no => { const o = D.unitOrient[no]; return `<div class="grid__col"><b>Daire ${no}</b><small>${esc(o.label_tr)}</small></div>`; }).join('')}</div>
    ${rows}
    <div class="grid__row grid__row--shops"><div class="grid__fl">Zemin</div>${shops.map(u => CELL(u)).join('')}<div class="grid__sp"></div><div class="grid__sp"></div></div></div>`;
}
function floorCounts(fl) {
  const c = { available: 0, reserved: 0, sold: 0 };
  units.filter(u => u.floor === fl).forEach(u => c[u.status]++);
  return c;
}
function viewPlan() {
  const fl = S.planFloor;
  const chips = [6, 5, 4, 3, 2, 1, 0].map(n => `<button class="chip ${fl === n ? 'is-on' : ''}" data-floor="${n}">${n === 0 ? 'Zemin' : n + '. kat'}</button>`).join('');
  const c = floorCounts(fl);
  const cellSvg = (u, x, y, w, h, label) => {
    const m = matches(u); const st = STATUS[u.status];
    return `<g class="pcell ${m ? '' : 'is-dim'} ${S.sel === u.id ? 'is-sel' : ''}" data-id="${u.id}" style="--c:${st.color}" tabindex="${m ? 0 : -1}" role="button" aria-label="${esc(unitName(u))}, ${st.label}">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>
      <text x="${x + w / 2}" y="${y + h / 2 - 14}" class="t1">${label}</text>
      <text x="${x + w / 2}" y="${y + h / 2 + 6}" class="t2">${fmtM2(u.m2)} m²</text>
      <text x="${x + w / 2}" y="${y + h / 2 + 24}" class="t3">${fmtM(u.price)}</text>
      <text x="${x + w / 2}" y="${y + h / 2 + 42}" class="t4">${st.label}</text></g>`;
  };
  let svg;
  if (fl === 0) {
    const shops = units.filter(u => u.kind === 'dukkan'); const tot = shops.reduce((s, u) => s + u.m2, 0);
    let x = 50; const W = 500;
    const cells = shops.map(u => { const w = Math.round(W * u.m2 / tot); const s = cellSvg(u, x, 130, w - 6, 150, 'Dükkan ' + u.no); x += w; return s; }).join('');
    svg = `<svg viewBox="0 0 600 420" class="plansvg">
      <text x="300" y="60" class="side">ÜST YOL</text><text x="300" y="380" class="side">ALT YOL</text>${cells}
      <text x="300" y="320" class="note">Zemin kat dükkanları · genişlikler m²'ye göre temsili</text></svg>`;
  } else {
    const g = (no) => byId(fl + '-' + no);
    svg = `<svg viewBox="0 0 600 420" class="plansvg">
      <rect x="10" y="10" width="580" height="400" rx="6" class="outline"/>
      <text x="300" y="30" class="side">ÜST YOL (ön)</text><text x="300" y="404" class="side">ALT YOL (arka)</text>
      <text x="26" y="215" class="side side--v" transform="rotate(-90 26 215)">BATI</text><text x="578" y="215" class="side side--v" transform="rotate(90 578 215)">DOĞU</text>
      ${cellSvg(g(2), 120, 42, 170, 120, 'Daire 2')}${cellSvg(g(1), 300, 42, 170, 120, 'Daire 1')}
      ${cellSvg(g(3), 40, 172, 130, 76, 'Daire 3')}${cellSvg(g(6), 430, 172, 130, 76, 'Daire 6')}
      <g class="core"><rect x="180" y="172" width="240" height="76" rx="3"/><text x="300" y="214" class="note">Merdiven · asansör · sirkülasyon (temsili)</text></g>
      ${cellSvg(g(4), 120, 258, 170, 120, 'Daire 4')}${cellSvg(g(5), 300, 258, 170, 120, 'Daire 5')}
    </svg>`;
  }
  return `<div class="plan"><div class="chips plan__floors">${chips}</div>
    <div class="plan__sum"><b>${floorName(fl)}</b> — ${c.available} boş · ${c.reserved} rezerve · ${c.sold} satıldı</div>
    ${svg}<p class="hint">Şematik yerleşim; ölçekli değildir. Konumlar <i>facade_orient.json</i> yön bilgisine göredir (Daire 1–2 üst yol, 4–5 alt yol, 3 batı, 6 doğu).</p></div>`;
}
const COLS = [
  ['name', 'Daire', u => unitName(u)], ['floor', 'Kat', u => u.floor === 0 ? 'Zemin' : u.floor],
  ['m2', 'm²', u => fmtM2(u.m2)], ['rooms', 'Oda', u => u.kind === 'dukkan' ? '—' : u.tip, 'hide-s'],
  ['facing', 'Cephe', u => FACING[u.facing], 'hide-s'], ['price', 'Fiyat', u => fmtTL(u.price)],
  ['ppm', '₺/m²', u => fmtTL(u.price / u.m2), 'hide-s'], ['status', 'Durum', u => `<span class="pill" style="--c:${STATUS[u.status].color}"><i></i>${STATUS[u.status].label}</span>`]
];
const sortVal = (u, k) => ({ name: u.floor * 10 + u.no + (u.kind === 'dukkan' ? -100 : 0), floor: u.floor * 10 + u.no, m2: u.m2, rooms: u.rooms, facing: u.facing, price: u.price, ppm: u.price / u.m2, status: STATUS_KEYS.indexOf(u.status) }[k]);
function viewList() {
  const { key, dir } = S.sort;
  const rows = units.filter(matches).sort((a, b) => { const x = sortVal(a, key), y = sortVal(b, key); return (x > y ? 1 : x < y ? -1 : 0) * dir || sortVal(a, 'floor') - sortVal(b, 'floor'); });
  return `<div class="tablewrap"><table class="tbl"><thead><tr>${COLS.map(c => `<th class="${c[3] || ''} ${S.sort.key === c[0] ? 'is-sorted' : ''}" data-sort="${c[0]}" tabindex="0">${c[1]}${S.sort.key === c[0] ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(u => `<tr data-id="${u.id}" class="${S.sel === u.id ? 'is-sel' : ''}" tabindex="0">${COLS.map(c => `<td class="${c[3] || ''}">${c[2](u)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="8" class="empty">Filtrelere uyan birim yok.</td></tr>'}</tbody></table></div>`;
}
function renderView(anim) {
  const el = $('#view');
  el.innerHTML = { facade: viewFacade, plan: viewPlan, grid: viewGrid, list: viewList }[S.view]();
  S.builtKey = viewKey();
  $$('[data-id]', el).forEach((n, i) => n.style.setProperty('--i', i));
  $$('.grid__row,.tbl tbody tr', el).forEach((n, i) => n.style.setProperty('--r', i));
  el.classList.remove('vt-in'); if (anim && !RM.matches) { void el.offsetWidth; el.classList.add('vt-in'); }
  $$('.tabs button').forEach(b => b.classList.toggle('is-on', b.dataset.view === S.view));
  const sc = $('.facade__scroll');
  if (sc && sc.scrollWidth > sc.clientWidth + 4) { sc.scrollLeft = S.facadeScroll != null ? S.facadeScroll : (sc.scrollWidth - sc.clientWidth) * 0.63; sc.onscroll = () => S.facadeScroll = sc.scrollLeft; }
  if (S.view === 'facade') attachFx(); else if (window.ECEFX) { ECEFX.hover(null); }
}
function renderLegend() {
  const c = { available: 0, reserved: 0, sold: 0 }; flats().forEach(u => c[u.status]++);
  $('#legend').innerHTML = STATUS_KEYS.map(k => `<span class="lg" style="--c:${STATUS[k].color}"><i></i>${STATUS[k].label} <b>${c[k]}</b></span>`).join('') + '<span class="lg lg--n">Daireler (36) · <u>örnek veri</u></span>';
}
function renderResultInfo() {
  const n = flats().filter(matches).length, nd = units.filter(u => u.kind === 'dukkan' && matches(u)).length;
  $('#resultInfo').innerHTML = `<b>${n}</b> / 36 daire${nd ? ` · ${nd} dükkan` : ''} uyuyor`;
  const k = activeFilterCount(); const b = $('#filterCount'); b.textContent = k; b.hidden = !k;
}

/* ---------- detay paneli ---------- */
function tourLinks(u) {
  const ext = C.exteriorTourUrl + '?unit=' + encodeURIComponent(u.id);
  return `<a class="btn btn--primary" href="${esc(C.tourUrl)}" target="_blank" rel="noopener">Sanal Turu Gez</a>
          <a class="btn btn--ghost" href="${esc(ext)}" target="_blank" rel="noopener">Dış cephe turu</a>`;
}
function renderDetail() {
  const el = $('#detail'); const u = S.sel && byId(S.sel);
  if (!u) {
    const c = { available: 0, reserved: 0, sold: 0 }; flats().forEach(x => c[x.status]++);
    el.innerHTML = `<div class="detail__empty"><div class="eyebrow">Birim detayı</div><h2>Bir daire seçin</h2>
      <p>Cephe görselinde, kat planında, ızgarada veya listede bir daireye tıklayın.</p>
      <ul class="mini">${STATUS_KEYS.map(k => `<li style="--c:${STATUS[k].color}"><i></i>${STATUS[k].label}<b>${c[k]}</b></li>`).join('')}</ul>
      <button class="btn btn--ghost" id="dReport">Özet raporu aç</button></div>`;
    el.classList.remove('is-open'); updateScrim(); S.lastDetail = null; return;
  }
  const isShop = u.kind === 'dukkan'; const st = STATUS[u.status];
  const rooms = isShop ? '' : `<h3>Oda alanları <small>(tip plan değerleri, building.json)</small></h3>
    <table class="rooms"><tbody>${D.rooms.map(r => `<tr><td>${esc(r.label)}</td><td>${fmtM2(r.m2)} m²</td></tr>`).join('')}</tbody></table>`;
  const plan = (!isShop && Math.abs(u.m2 - 81.65) < 0.01) ? `<figure class="planimg"><img src="img/plan_2d_8165-m.jpg" alt="2+1 daire planı" loading="lazy"><figcaption>2+1 · 81,65 m² tip planı</figcaption></figure>` : '';
  const admin = S.admin ? `<div class="admin"><h3>Yönetici</h3>
      <label>Durum<select id="aStatus">${STATUS_KEYS.map(k => `<option value="${k}" ${u.status === k ? 'selected' : ''}>${STATUS[k].label}</option>`).join('')}</select></label>
      <label>Fiyat (₺)<input id="aPrice" type="number" min="0" step="10000" value="${u.price}"></label>
      <div class="admin__btns"><button class="btn btn--sm btn--primary" id="aSave">Kaydet</button>${overrides[u.id] ? '<button class="btn btn--sm" id="aRevert">Örneğe döndür</button>' : ''}</div></div>` : '';
  el.innerHTML = `<button class="detail__close" id="dClose" aria-label="Kapat">×</button>
    <div class="eyebrow">${isShop ? 'Dükkan' : 'Daire'} · ${esc(u.id)} <span class="chip-sample chip-sample--sm">Örnek veri</span></div>
    <h2>${esc(unitName(u))}</h2>
    <div class="pill pill--lg" style="--c:${st.color}"><i></i>${st.label}${u.edited ? ' · düzenlendi' : ''}</div>
    <div class="price"><b data-count="${u.price}">${fmtTL(u.price)}</b><small>${fmtTL(u.price / u.m2)} / m²</small></div>
    <dl class="facts">
      <div><dt>Kat</dt><dd>${u.floor === 0 ? 'Zemin' : u.floor}</dd></div>
      <div><dt>${isShop ? 'Dükkan no' : 'Daire no'}</dt><dd>${isShop ? 'D' + u.no : u.no}</dd></div>
      <div><dt>Brüt alan</dt><dd>${fmtM2(u.m2)} m²</dd></div>
      <div><dt>Oda</dt><dd>${isShop ? '—' : esc(u.tip) + ' (' + u.rooms + ' oda)'}</dd></div>
      <div><dt>Cephe</dt><dd>${isShop ? 'Zemin kat' : esc(D.unitOrient[u.no].label_tr)}</dd></div>
      <div><dt>Balkon</dt><dd>${u.balcony ? fmtM2(u.balcony) + ' m²' : '—'}</dd></div>
    </dl>
    <div class="actions">${isShop ? '<a class="btn btn--ghost" href="' + esc(C.exteriorTourUrl) + '?unit=' + encodeURIComponent(u.id) + '" target="_blank" rel="noopener">Dış cephe turu</a>' : tourLinks(u)}</div>
    ${admin}${plan}${rooms}
    <div class="detail__foot"><button class="link" id="dCopy">Bu birimin bağlantısını kopyala</button><button class="link" id="dPrint">Yazdır</button></div>`;
  el.classList.add('is-open'); updateScrim();
  if (S.lastDetail !== u.id && !RM.matches) {
    Array.from(el.children).forEach((k, i) => { k.style.setProperty('--i', i); k.classList.add('rv'); });
    $$('.facts div', el).forEach((d, i) => { d.style.setProperty('--i', i + 3); d.classList.add('rv'); });
    countUp($('[data-count]', el), 1100, 260);
  }
  S.lastDetail = u.id;
}
function countUp(n, dur, delay) {
  if (!n) return; const to = +n.dataset.count; n.textContent = fmtTL(0); const t0 = performance.now() + delay;
  (function f(now) { const p = Math.min(1, Math.max(0, (now - t0) / dur)); n.textContent = fmtTL(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(f); else n.textContent = fmtTL(to); })(performance.now());
}
function updateScrim() {
  const detailScrim = $('#detail').classList.contains('is-open') && !(S.view === 'facade' && window.innerWidth <= 700);   // mobil cephede push-in görünsün
  const open = detailScrim || $('#filters').classList.contains('is-open');
  $('#scrim').hidden = !(open && window.matchMedia('(max-width:1100px)').matches);
}
function select(id, opts = {}) {
  S.sel = id;
  if (id) { const u = byId(id); if (u) S.planFloor = u.floor; history.replaceState(null, '', location.pathname + location.search + '#u=' + id); }
  else history.replaceState(null, '', location.pathname + location.search);
  refresh(false);
  if (S.view === 'facade' && window.ECEFX) { ECEFX.select(id && ZONES && ZONES.some(z => z.id === id) ? id : null); setCaption(); }
  if (id && S.view === 'facade' && window.innerWidth <= 700) {   // mobil: cephe, alttan açılan panelin üstünde görünsün
    const f = $('.facade'); if (f) window.scrollTo({ top: Math.max(0, f.getBoundingClientRect().top + window.scrollY - 104), behavior: RM.matches ? 'auto' : 'smooth' });
  }
}

/* ---------- rapor ---------- */
function stats(list) {
  const r = { n: list.length, total: 0, by: {} };
  STATUS_KEYS.forEach(k => r.by[k] = { n: 0, sum: 0 });
  list.forEach(u => { r.total += u.price; r.by[u.status].n++; r.by[u.status].sum += u.price; });
  r.avg = r.n ? r.total / r.n : 0; r.m2 = list.reduce((s, u) => s + u.m2, 0);
  return r;
}
function renderReport() {
  const el = $('#report'); let list = S.reportShops ? units.slice() : flats();
  if (S.reportScope === 'filtered') list = list.filter(matches);
  const st = stats(list), shops = stats(units.filter(u => u.kind === 'dukkan'));
  const bar = STATUS_KEYS.map(k => `<span style="width:${st.n ? 100 * st.by[k].n / st.n : 0}%;background:${STATUS[k].color}" title="${STATUS[k].label}"></span>`).join('');
  const rowOf = (label, l) => { const s = stats(l); return `<tr><th>${label}</th><td>${s.n}</td>${STATUS_KEYS.map(k => `<td>${s.by[k].n}</td>`).join('')}<td>${fmtM(s.total)}</td><td>${s.n ? fmtM(s.avg) : '—'}</td><td>${pct(s.by.sold.n, s.n)}</td></tr>`; };
  const floorRows = [6, 5, 4, 3, 2, 1].map(f => rowOf(f + '. kat', list.filter(u => u.floor === f))).join('') + (S.reportShops ? rowOf('Zemin (dükkan)', list.filter(u => u.floor === 0)) : '');
  const faceRows = ['street_a', 'end_west', 'street_b', 'end_east'].map(k => rowOf(FACING[k], list.filter(u => u.facing === k))).join('');
  el.innerHTML = `<div class="report__sheet">
    <div class="report__bar noprint"><h2>Özet rapor</h2><span class="sp"></span>
      <label class="chk"><input type="checkbox" id="rShops" ${S.reportShops ? 'checked' : ''}> Dükkanları dahil et</label>
      <select id="rScope"><option value="all" ${S.reportScope === 'all' ? 'selected' : ''}>Tüm birimler</option><option value="filtered" ${S.reportScope === 'filtered' ? 'selected' : ''}>Yalnızca filtrelenenler</option></select>
      <button class="btn btn--primary btn--sm" id="rPrint">Yazdır / PDF</button><button class="btn btn--sm" id="rClose">Kapat</button></div>
    <div class="report__head"><div class="eyebrow">ECE Prestige Konutları · Parsel ${esc(D.meta.parcel)}</div>
      <h1>Satış durumu raporu</h1>
      <p class="report__meta">${new Date().toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })} · Kapsam: ${S.reportScope === 'all' ? 'tüm' : 'filtrelenmiş'} ${S.reportShops ? 'daire ve dükkanlar' : 'daireler'} (${st.n} birim) · <b class="sample">ÖRNEK VERİ — fiyatlar ve durumlar gerçek değildir</b></p></div>
    <div class="kpis">
      <div class="kpi"><small>Toplam birim</small><b>${st.n}</b></div>
      ${STATUS_KEYS.map(k => `<div class="kpi" style="--c:${STATUS[k].color}"><small><i></i>${STATUS[k].label}</small><b>${st.by[k].n}</b><em>${pct(st.by[k].n, st.n)}</em></div>`).join('')}
      <div class="kpi"><small>Satış oranı (adet)</small><b>${pct(st.by.sold.n, st.n)}</b></div>
      <div class="kpi"><small>Satış oranı (değer)</small><b>${pct(st.by.sold.sum, st.total)}</b></div>
      <div class="kpi"><small>Toplam portföy değeri</small><b>${fmtM(st.total)}</b></div>
      <div class="kpi"><small>Ortalama fiyat</small><b>${st.n ? fmtM(st.avg) : '—'}</b></div>
      <div class="kpi"><small>Ort. ₺/m²</small><b>${st.n ? fmtTL(st.total / st.m2) : '—'}</b></div>
      <div class="kpi"><small>Satılan değer</small><b>${fmtM(st.by.sold.sum)}</b></div>
      <div class="kpi"><small>Kalan (boş + rezerve)</small><b>${fmtM(st.by.available.sum + st.by.reserved.sum)}</b></div>
      <div class="kpi"><small>Fiyat aralığı</small><b class="kpi--sm">${st.n ? fmtM(Math.min(...list.map(u => u.price))) + ' – ' + fmtM(Math.max(...list.map(u => u.price))) : '—'}</b></div>
    </div>
    <div class="stack" aria-hidden="true">${bar}</div>
    <h3>Duruma göre</h3>
    <table class="rtbl"><thead><tr><th>Durum</th><th>Adet</th><th>Oran</th><th>Toplam</th><th>Ortalama</th></tr></thead><tbody>
      ${STATUS_KEYS.map(k => `<tr><th><span class="pill" style="--c:${STATUS[k].color}"><i></i>${STATUS[k].label}</span></th><td>${st.by[k].n}</td><td>${pct(st.by[k].n, st.n)}</td><td>${fmtM(st.by[k].sum)}</td><td>${st.by[k].n ? fmtM(st.by[k].sum / st.by[k].n) : '—'}</td></tr>`).join('')}
      <tr class="tot"><th>Toplam</th><td>${st.n}</td><td>100%</td><td>${fmtM(st.total)}</td><td>${st.n ? fmtM(st.avg) : '—'}</td></tr></tbody></table>
    <h3>Kata göre</h3><div class="tablewrap"><table class="rtbl rtbl--wide"><thead><tr><th>Kat</th><th>Adet</th><th>Boş</th><th>Rez.</th><th>Satıldı</th><th>Toplam</th><th>Ort.</th><th>Satış %</th></tr></thead><tbody>${floorRows}</tbody></table></div>
    <h3>Cepheye göre</h3><div class="tablewrap"><table class="rtbl rtbl--wide"><thead><tr><th>Cephe</th><th>Adet</th><th>Boş</th><th>Rez.</th><th>Satıldı</th><th>Toplam</th><th>Ort.</th><th>Satış %</th></tr></thead><tbody>${faceRows}</tbody></table></div>
    ${S.reportShops ? '' : `<p class="report__note">Zemin kat dükkanları (4 adet: ${shops.by.available.n} boş, ${shops.by.reserved.n} rezerve, ${shops.by.sold.n} satıldı; toplam ${fmtM(shops.total)}) rapora dahil değildir.</p>`}
    <p class="report__note">Kaynak: building.json (alanlar, tip planı, yön bilgisi). Fiyatlar ve durumlar bu demo için <b>örnek veridir</b>; yönetici modunda değiştirilebilir.</p>
  </div>`;
}
function openReport() { renderReport(); $$('#report .kpi').forEach((k, i) => k.style.setProperty('--i', i)); $('#report').hidden = false; document.body.classList.add('has-report'); $('#report').scrollTop = 0; }
function closeReport() { $('#report').hidden = true; document.body.classList.remove('has-report'); }

/* ---------- yönetici ---------- */
function setAdmin(on) {
  S.admin = on; $('#adminBar').hidden = !on; $('#btnAdmin').setAttribute('aria-pressed', on); $('#btnAdmin').classList.toggle('is-on', on);
  document.body.classList.toggle('is-admin', on); renderDetail();
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2600); }
function exportJSON() {
  const payload = { app: 'ece-daire-secici', version: 1, exportedAt: new Date().toISOString(), sampleData: true, overrides,
    units: units.map(u => ({ id: u.id, kat: u.floor, daire: u.no, m2: u.m2, durum: u.status, fiyat: u.price })) };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'ece-daire-secici-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('JSON dışa aktarıldı');
}
function importJSON(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result); const next = {}; let n = 0;
      const put = (id, status, price) => { if (!byId(id)) return; const o = {}; if (STATUS[status]) o.status = status; if (Number.isFinite(+price) && +price > 0) o.price = +price; if (Object.keys(o).length) { next[id] = o; n++; } };
      if (j.overrides && typeof j.overrides === 'object') Object.entries(j.overrides).forEach(([id, o]) => put(id, o.status, o.price));
      else if (Array.isArray(j.units)) j.units.forEach(x => put(x.id, x.durum || x.status, x.fiyat || x.price));
      else throw new Error('format');
      overrides = next; saveOverrides(); applyOverrides(); refresh(true); toast(n + ' birim içe aktarıldı');
    } catch (e) { toast('Geçersiz JSON dosyası'); }
  };
  rd.readAsText(file);
}

/* ---------- ana yenileme ---------- */
const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
const viewKey = () => S.view + (S.view === 'plan' ? S.planFloor : '');
function attachFx() {
  const root = $('.facade'); if (!root || !window.ECEFX) return;
  ECEFX.attach({ root, inner: $('.facade__in', root), scroller: $('.facade__scroll', root), canvas: $('canvas.fx', root), viewBox: C.facadeViewBox, zones: ZONES });
  ECEFX.select(S.sel && ZONES.some(z => z.id === S.sel) ? S.sel : null, { silent: true, instant: true });
  setCaption();
}
function setCaption() {
  const t = $('.facade__lbt'); const u = S.sel && byId(S.sel);
  if (t) t.innerHTML = u ? `<b>${esc(unitName(u))}</b><i></i>${fmtM2(u.m2)} m²<i></i>${fmtM(u.price)}<i></i>${STATUS[u.status].label}` : '';
}
function patchView() {
  /* DOM'u yeniden kurmadan durum/dim sınıflarını güncelle: crossfade + kademeli (stagger) geçiş */
  const el = $('#view'); const changed = [];
  $$('[data-id]', el).forEach(n => {
    const u = byId(n.dataset.id); if (!u) return; const m = matches(u);
    const wasDim = n.classList.contains('is-dim');
    if (wasDim === m) changed.push({ id: u.id, m });
    n.classList.toggle('is-dim', !m); n.classList.toggle('is-sel', S.sel === u.id);
    n.style.setProperty('--c', STATUS[u.status].color);
    if (n.tagName.toLowerCase() === 'polygon') { n.setAttribute('tabindex', m ? 0 : -1); n.setAttribute('aria-label', `${unitName(u)}, ${STATUS[u.status].label}`); }
  });
  el.classList.add('stagger'); clearTimeout(patchView._t); patchView._t = setTimeout(() => el.classList.remove('stagger'), 1400);
  if (S.view === 'facade' && window.ECEFX && changed.length) ECEFX.ripple(changed.filter(c => c.m).map(c => c.id), { stagger: .055, str: .4 });
}
function switchView(v) {
  if (v === S.view) return;
  const el = $('#view'); if (RM.matches) { S.view = v; refresh(false); return; }
  el.classList.add('vt-out');
  setTimeout(() => { S.view = v; el.classList.remove('vt-out'); refresh(false, true); }, 230);
}
function refresh(full, anim) {
  if (full) renderFilters();
  const el = $('#view'), same = !full && S.builtKey === viewKey() && el.firstElementChild && S.view !== 'list';
  if (same) patchView(); else renderView(full ? false : (anim || S.builtKey !== viewKey()));
  renderLegend(); renderResultInfo(); renderDetail();
  if (S.view === 'facade' && window.ECEFX) { setCaption(); }
}

/* ---------- olaylar ---------- */
function bind() {
  bindFilters();
  document.addEventListener('click', e => {
    const t = e.target;
    const zone = t.closest('[data-id]');
    if (zone && $('#view').contains(zone)) { $('#tip').hidden = true; const u = byId(zone.dataset.id); if (u && matches(u)) select(u.id); return; }
    const tab = t.closest('.tabs button'); if (tab) { switchView(tab.dataset.view); return; }
    const gt = t.closest('[data-goto]'); if (gt) { switchView(gt.dataset.goto); return; }
    if (t.closest('.facade__reset')) { select(null); return; }
    const fl = t.closest('[data-floor]'); if (fl) { S.planFloor = +fl.dataset.floor; refresh(false, true); return; }
    const th = t.closest('th[data-sort]'); if (th) { const k = th.dataset.sort; S.sort = { key: k, dir: S.sort.key === k ? -S.sort.dir : 1 }; refresh(false); return; }
    const id = t.id || (t.closest('button') || {}).id;
    switch (id) {
      case 'dClose': select(null); break;
      case 'dReport': case 'btnReport': openReport(); break;
      case 'rClose': closeReport(); break;
      case 'rPrint': window.print(); break;
      case 'dPrint': window.print(); break;
      case 'btnAdmin': setAdmin(!S.admin); break;
      case 'btnExport': exportJSON(); break;
      case 'btnReset': if (confirm('Tüm yönetici değişiklikleri silinip örnek veriye dönülsün mü?')) { overrides = {}; saveOverrides(); applyOverrides(); refresh(true); toast('Örnek veriye sıfırlandı'); } break;
      case 'btnFilters': { const f = $('#filters'); const on = !f.classList.contains('is-open'); f.classList.toggle('is-open', on); $('#btnFilters').setAttribute('aria-expanded', on); updateScrim(); break; }
      case 'scrim': $('#filters').classList.remove('is-open'); $('#btnFilters').setAttribute('aria-expanded', false); if (S.sel) select(null); else updateScrim(); break;
      case 'aSave': { const u = S.sel; const st = $('#aStatus').value, pr = +$('#aPrice').value; if (!(pr > 0)) { toast('Geçerli bir fiyat girin'); break; } overrides[u] = { status: st, price: pr }; saveOverrides(); applyOverrides(); refresh(true); toast('Kaydedildi (bu tarayıcıda)'); break; }
      case 'aRevert': delete overrides[S.sel]; saveOverrides(); applyOverrides(); refresh(true); toast('Örnek değere döndürüldü'); break;
      case 'dCopy': { const url = location.href.split('#')[0] + '#u=' + S.sel; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Bağlantı kopyalandı'), () => toast(url)); break; }
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'rShops') { S.reportShops = e.target.checked; renderReport(); }
    if (e.target.id === 'rScope') { S.reportScope = e.target.value; renderReport(); }
    if (e.target.id === 'fileImport' && e.target.files[0]) { importJSON(e.target.files[0]); e.target.value = ''; }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#report').hidden) closeReport(); else if (S.sel) select(null); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.zone,.pcell,tr[data-id],th[data-sort]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  // araç ipucu (cephe/plan)
  const tip = $('#tip');
  document.addEventListener('pointermove', e => {
    const z = e.target.closest && e.target.closest('.zone,.pcell,.cell');
    if (!z || e.pointerType === 'touch' || z.classList.contains('is-dim')) { tip.hidden = true; return; }
    const u = byId(z.dataset.id); if (!u) return;
    tip.innerHTML = `<b>${esc(unitName(u))}</b><span>${fmtM2(u.m2)} m² · ${fmtM(u.price)}</span><span class="tip__s" style="--c:${STATUS[u.status].color}"><i></i>${STATUS[u.status].label}</span>`;
    tip.hidden = false; const w = tip.offsetWidth;
    tip.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 16) + 'px';
  });
  document.addEventListener('pointerleave', () => tip.hidden = true);
  $('#view').addEventListener('pointerleave', () => tip.hidden = true);
  $('#view').addEventListener('pointerover', e => {
    const z = e.target.closest && e.target.closest('.zone'); if (!window.ECEFX) return;
    if (z && !z.classList.contains('is-dim')) ECEFX.hover(z.dataset.id); else ECEFX.hover(null);
  });
  $('#view').addEventListener('pointerleave', () => window.ECEFX && ECEFX.hover(null));
  window.addEventListener('beforeprint', () => document.body.classList.add('printing'));
  window.addEventListener('afterprint', () => document.body.classList.remove('printing'));
  window.addEventListener('hashchange', fromHash);
}
function fromHash() { const m = /u=([\w-]+)/.exec(location.hash); if (m && byId(m[1])) { S.sel = m[1]; S.planFloor = byId(m[1]).floor; refresh(false); } }

function runIntro(q) {
  const intro = $('#intro'); const body = document.body;
  if (q.get('intro') === '0' || RM.matches) { intro.remove(); body.classList.remove('intro-on'); body.classList.add('intro-done'); return; }
  let done = false;
  const out = () => {
    if (done) return; done = true; intro.classList.add('is-out'); body.classList.remove('intro-on'); body.classList.add('intro-done');
    if (window.ECEFX) ECEFX.kb();
    setTimeout(() => { const sw = $('.facade__sweep'); if (sw) { sw.classList.add('go'); } }, 1500);
    setTimeout(() => intro.remove(), 1700);
    setInterval(() => { const sw = $('.facade__sweep'); if (sw && S.view === 'facade' && !S.sel) { sw.classList.remove('go', 'go2'); void sw.offsetWidth; sw.classList.add('go2'); } }, 26000);
  };
  body.classList.add('intro-play');
  setTimeout(out, +(q.get('introms') || 3300));
  intro.addEventListener('pointerdown', out); window.addEventListener('keydown', out, { once: true });
}
renderFilters(); bind();
const q = new URLSearchParams(location.search);
if (q.get('view') && ['facade', 'plan', 'grid', 'list'].includes(q.get('view'))) S.view = q.get('view');
fromHash();
if (q.get('admin') === '1') S.admin = false;
refresh(false);
if (q.get('admin') === '1') setAdmin(true);
runIntro(q);
window.__ece = { fx: () => window.ECEFX, S, units: () => units, byId, select, openReport, setAdmin, resetFilters, renderFilters, refresh };
})();
