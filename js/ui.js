// GlobePost UI — classic script. A search box with results, and a detail
// overlay that opens when you pick a parcel (search result or globe tap).

const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str).replace(/[&<>"]/g, (c) => ({ '&': '&', '<': '<', '>': '>', '"': '"' }[c]));
}

function tone(status) {
  return STATUS_META[status] ? STATUS_META[status].tone : 'pending';
}

/** "In transit · Arrived at Anchorage facility", without repeating the label. */
function progressLabel(st, last) {
  const label = STATUS_META[st].label;
  if (!last || last.title === label) return label;
  return `${label} · ${last.title}`;
}

function etaText(s, T) {
  const st = statusAt(s, T);
  if (st === 'delivered') return `Delivered ${fmtShort(s.end)}`;
  if (st === 'exception') return `Held ${fmtShort(s.end)}`;
  if (T < s.start) return `Ships ${fmtShort(s.start)}`;
  return `ETA ${fmtShort(s.end)}`;
}

function matches(s, q) {
  if (!q) return true;
  const hay = [
    s.tracking, s.carrier, s.recipient, s.service, s.id,
    s.origin.city, s.dest.city, s.origin.country, s.dest.country,
    s.originKey, s.destKey, ...s.keys,
  ].join(' ').toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}

function cardHTML(s, T, selected) {
  const st = statusAt(s, T);
  const tn = tone(st);
  const group = TONE_GROUP[tn] || 'scheduled';
  const p = Math.round(progressAt(s, T) * 100);
  const ev = lastEventAt(s, T);
  return `
  <button type="button" class="card${selected ? ' sel' : ''}" data-id="${s.id}">
    <div class="card-top">
      <span class="carrier">${esc(s.carrier)}</span>
      <span class="pill ${tn}">${esc(STATUS_META[st].label)}</span>
      <span class="when">${fmtShort(ev ? ev.t : s.start)}</span>
    </div>
    <div class="card-route">
      <span class="code">${s.originKey}</span>
      <span class="arrow">→</span>
      <span class="code">${s.destKey}</span>
      <span class="arrow via">${s.legs.length} leg${s.legs.length > 1 ? 's' : ''} · ${s.mode === 'sea' ? 'ocean' : 'air'}</span>
    </div>
    <div class="card-cities">${esc(s.origin.city)} <i>→</i> ${esc(s.dest.city)}</div>
    <div class="bar ${group}"><i style="width:${p}%"></i></div>
    <div class="card-foot">
      <span class="tn">${esc(s.tracking)}</span>
      <span class="eta">${esc(etaText(s, T))}</span>
    </div>
  </button>`;
}

function detailHTML(s, T) {
  const st = statusAt(s, T);
  const tn = tone(st);
  const group = TONE_GROUP[tn] || 'scheduled';
  const p = Math.round(progressAt(s, T) * 100);
  const hubs = s.keys.slice(1, -1);
  const last = lastEventAt(s, T);

  const events = s.events.map((e) => {
    const done = e.t <= T;
    const isNow = last && e === last;
    const t2 = tone(e.status);
    const cls = [done ? 'done' : '', isNow ? 'now' : '',
      t2 === 'delivered' ? 'green' : '', t2 === 'exception' ? 'red' : ''].filter(Boolean).join(' ');
    return `
      <li class="ev ${cls}">
        <div class="t">${esc(e.title)}</div>
        <div class="m">${esc(fmtStamp(e.t))} · ${esc(CITIES[e.cityKey].city)}</div>
        <div class="n">${esc(e.note)}</div>
      </li>`;
  }).join('');

  const currentNote = last ? last.note : 'Awaiting the first carrier scan.';
  const arrivalLabel = T < s.start
    ? `Departs ${fmtStamp(s.start)}`
    : st === 'delivered' || st === 'exception'
      ? `Arrived ${fmtStamp(s.end)}`
      : `ETA ${fmtStamp(s.end)}`;

  return `
  <div class="d-head">
    <span class="carrier">${esc(s.carrier)}</span>
    <span class="pill ${tn}">${esc(STATUS_META[st].label)}</span>
    <button type="button" class="copy" data-copy="${esc(s.tracking)}">Copy</button>
    <button type="button" class="copy" data-close aria-label="Close">✕</button>
  </div>

  <div class="d-tn">${esc(s.tracking)}</div>
  <p class="d-sub" style="color:var(--tx-2);font-size:12px;margin:6px 0 14px">
    ${esc(s.recipient)} · ${esc(s.service)} · <span style="font-family:var(--mono)">${esc(s.id)}</span>
  </p>

  <div class="route-big">
    <div class="route-end">
      <div class="code">${s.originKey}</div>
      <div class="name">${esc(s.origin.city)} <i>${esc(s.origin.country)}</i></div>
    </div>
    <div class="route-mid">
      <div class="line"></div>
      <div class="via">${hubs.length ? `via ${hubs.map((h) => esc(h)).join(' · ')}` : 'direct'}</div>
    </div>
    <div class="route-end to">
      <div class="code">${s.destKey}</div>
      <div class="name">${esc(s.dest.city)} <i>${esc(s.dest.country)}</i></div>
    </div>
  </div>

  <div class="progress-wrap">
    <div class="progress-top">
      <span>${esc(progressLabel(st, last))}</span>
      <b>${p}%</b>
    </div>
    <div class="bar ${group}"><i style="width:${p}%"></i></div>
    <div class="d-footnote">
      <span>${esc(arrivalLabel)}</span>
      <span>${esc(currentNote)}</span>
    </div>
  </div>

  <dl class="meta">
    <div><dt>Service</dt><dd>${esc(s.service)}</dd></div>
    <div><dt>Weight</dt><dd>${s.weight} kg</dd></div>
    <div><dt>Pieces</dt><dd>${s.pieces}</dd></div>
    <div><dt>Declared</dt><dd>${esc(s.value)}</dd></div>
    <div><dt>Distance</dt><dd>${Math.round(s.kmPlanned).toLocaleString('en-US')} km</dd></div>
    <div><dt>Mode</dt><dd>${s.mode === 'sea' ? 'Ocean' : 'Air'}</dd></div>
  </dl>

  <h3 class="sec-title">Tracking history</h3>
  <ul class="events">${events}</ul>

  <div class="d-actions">
    <button type="button" class="btn" data-fly="${s.id}">Fly to route</button>
    <button type="button" class="btn sub" data-copy="${esc(s.tracking)}">Copy number</button>
  </div>`;
}

function initUI({ shipments, onSelect }) {
  const detailEl = $('detailView');
  const resultsEl = $('results');
  const searchEl = $('search');
  const clearEl = $('searchClear');
  const clockDateEl = $('clockDate');
  const clockTimeEl = $('clockTime');

  let T = 0;
  let selectedId = null;
  let detailFor = null;
  let lastDetailHtml = null;
  let lastResultsHtml = null;
  let query = '';
  let resultsOpen = false;

  function renderResults() {
    if (!resultsOpen) {
      resultsEl.hidden = true;
      return;
    }
    const shown = shipments.filter((s) => matches(s, query)).slice(0, 8);
    const html = shown.length
      ? shown.map((s) => cardHTML(s, T, s.id === selectedId)).join('')
      : `<div class="empty"><b>Nothing found for “${esc(query)}”</b>Try a tracking number, a city, a carrier or a recipient name.</div>`;
    if (html !== lastResultsHtml) {
      lastResultsHtml = html;
      resultsEl.innerHTML = html;
    }
    resultsEl.hidden = false;
  }

  function renderDetail() {
    const s = shipments.find((x) => x.id === selectedId);
    if (!s) {
      detailEl.hidden = true;
      detailFor = null;
      lastDetailHtml = null;
      return;
    }
    const html = detailHTML(s, T);
    if (detailFor === s.id && html === lastDetailHtml) return;
    const keep = (detailFor === s.id) ? detailEl.scrollTop : 0;
    detailFor = s.id;
    lastDetailHtml = html;
    detailEl.innerHTML = html;
    detailEl.scrollTop = keep;
    detailEl.hidden = false;
  }

  function setTime(t) {
    T = t;
    clockDateEl.textContent = fmtFull(t);
    clockTimeEl.textContent = `${fmtTime(t)} UTC · ${fmtDayLabel(t)}`;
    renderDetail();
    if (resultsOpen) renderResults();
  }

  function setSelected(id, { fly = false } = {}) {
    selectedId = id;
    if (id) {
      resultsOpen = false;
      renderResults();
    }
    renderDetail();
    if (onSelect) onSelect(id, { fly });
  }

  resultsEl.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card) setSelected(card.dataset.id, { fly: true });
  });

  detailEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) {
      setSelected(null);
      return;
    }
    const fly = e.target.closest('[data-fly]');
    if (fly && onSelect) onSelect(fly.dataset.fly, { fly: true });
    const cp = e.target.closest('[data-copy]');
    if (cp) copy(cp.dataset.copy);
  });

  function copy(text) {
    const done = () => toast(`Copied ${text}`);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  searchEl.addEventListener('input', () => {
    query = searchEl.value.trim().toLowerCase();
    clearEl.hidden = !query;
    resultsOpen = !!query;
    lastResultsHtml = null;
    renderResults();
  });
  searchEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = resultsEl.querySelector('.card');
      if (first) setSelected(first.dataset.id, { fly: true });
    } else if (e.key === 'Escape') {
      closeSearch();
    }
  });
  clearEl.addEventListener('click', closeSearch);

  function closeSearch() {
    searchEl.value = '';
    query = '';
    clearEl.hidden = true;
    resultsOpen = false;
    lastResultsHtml = null;
    renderResults();
  }

  // Tapping empty globe space closes the results dropdown.
  document.addEventListener('pointerdown', (e) => {
    if (!resultsOpen) return;
    if (e.target.closest('.search') || e.target.closest('#results')) return;
    resultsOpen = false;
    renderResults();
  });

  renderDetail();

  return {
    setTime,
    setSelected,
    toast,
    get selectedId() { return selectedId; },
    refreshSearch() {
      lastResultsHtml = null;
      if (resultsOpen) renderResults();
      renderDetail();
    },
  };
}

function fmtDayLabel(t) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(t));
}
