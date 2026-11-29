// GlobePost boot — classic script. Real-time clock (Date.now), no backend:
// the globe runs itself and admin packages arrive via the localStorage
// `storage` event (other tabs) or a focus re-check (same tab).

const loadingEl = document.getElementById('loading');
const canvasEl = document.getElementById('globe');

let globe = null;
let ui = null;
let lastUi = 0;
let forceUi = true;

function fail(err) {
  console.error(err);
  loadingEl.classList.remove('done');
  loadingEl.innerHTML = `<div class="empty"><b>Could not start the 3D globe</b>${String(err && err.message ? err.message : err)}</div>`;
}

function boot() {
  initFleet();

  ui = initUI({
    shipments: SHIPMENTS,
    onSelect: (id, opts) => { if (globe && id) globe.select(id, opts); },
  });

  const earthMaps = buildEarthMaps();
  globe = createGlobe({
    canvas: canvasEl,
    earthMaps,
    shipments: SHIPMENTS,
    dotTexture: softDotTexture(),
  });
  loadingEl.classList.add('done');

  // Tap a parcel on the globe.
  let down = null;
  canvasEl.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvasEl.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t;
    down = null;
    if (moved > 10 || dt > 600) return;
    const id = globe.pick(e.clientX, e.clientY);
    if (id) ui.setSelected(id, { fly: true });
  });

  // --- admin packages from localStorage ---
  let lastAdminRaw = null;
  try { lastAdminRaw = localStorage.getItem(ADMIN_KEY); } catch { /* ignore */ }

  function refreshFromStorage() {
    try { lastAdminRaw = localStorage.getItem(ADMIN_KEY); } catch { /* ignore */ }
    syncAdminShipments();
    globe.setShipments();
    if (ui.selectedId && !SHIPMENTS.some((s) => s.id === ui.selectedId)) ui.setSelected(null);
    ui.refreshSearch();
    ui.toast(`Package list updated · ${SHIPMENTS.length} on the globe`);
  }

  // Another tab (the admin page) wrote new packages.
  window.addEventListener('storage', (e) => {
    if (e.key === ADMIN_KEY || e.key === null) refreshFromStorage();
  });

  // Same tab: localStorage does not fire `storage` here, so re-check on focus.
  function checkAdminChanged() {
    let raw = null;
    try { raw = localStorage.getItem(ADMIN_KEY); } catch { /* ignore */ }
    if (raw !== lastAdminRaw) refreshFromStorage();
  }
  window.addEventListener('focus', checkAdminChanged);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkAdminChanged();
  });

  // --- real-time loop ---
  function loop() {
    requestAnimationFrame(loop);
    if (!globe) return;
    const T = Date.now();
    reanchorAll(T);
    globe.update(T);
    globe.render();
    const now = performance.now();
    if (forceUi || now - lastUi > 110) {
      lastUi = now;
      forceUi = false;
      ui.setTime(T);
    }
  }
  loop();
}

try {
  boot();
} catch (err) {
  fail(err);
}

// The console (admin) page lives at /console/ and ships with the site.
// Hide the link only when the page is really gone (404); other answers
// (405 from a server that dislikes HEAD, offline file:// copy) keep it.
fetch('console/index.html', { method: 'HEAD' })
  .then((res) => { if (res.status === 404) document.querySelector('.admin-link').hidden = true; })
  .catch(() => { /* local copy — keep the link */ });
