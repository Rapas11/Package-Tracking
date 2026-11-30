// GlobePost data model — classic script (no modules).
// Ships a procedurally generated fleet that runs on the real clock: finished
// packages are retired and replaced by brand-new ones, so the globe always
// shows 150 different parcels. Admin packages are kept in localStorage.

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** localStorage key shared with admin.html. */
const ADMIN_KEY = 'globepost.admin.packages';

const CITIES = {
  SHA: { city: 'Shanghai', country: 'China', lat: 31.2304, lon: 121.4737 },
  ANC: { city: 'Anchorage', country: 'United States', lat: 61.2181, lon: -149.9003 },
  SDF: { city: 'Louisville', country: 'United States', lat: 38.2527, lon: -85.7585 },
  JFK: { city: 'New York', country: 'United States', lat: 40.7128, lon: -74.006 },
  LAX: { city: 'Los Angeles', country: 'United States', lat: 34.0522, lon: -118.2437 },
  SZX: { city: 'Shenzhen', country: 'China', lat: 22.5431, lon: 114.0579 },
  HKG: { city: 'Hong Kong', country: 'SAR China', lat: 22.3193, lon: 114.1694 },
  MEM: { city: 'Memphis', country: 'United States', lat: 35.1495, lon: -90.049 },
  ORD: { city: 'Chicago', country: 'United States', lat: 41.8781, lon: -87.6298 },
  DEL: { city: 'New Delhi', country: 'India', lat: 28.6139, lon: 77.209 },
  DXB: { city: 'Dubai', country: 'UAE', lat: 25.2048, lon: 55.2708 },
  FRA: { city: 'Frankfurt', country: 'Germany', lat: 50.1109, lon: 8.6821 },
  LHR: { city: 'London', country: 'United Kingdom', lat: 51.5072, lon: -0.1276 },
  GRU: { city: 'São Paulo', country: 'Brazil', lat: -23.5505, lon: -46.6333 },
  BOG: { city: 'Bogotá', country: 'Colombia', lat: 4.711, lon: -74.0721 },
  MIA: { city: 'Miami', country: 'United States', lat: 25.7617, lon: -80.1918 },
  YYZ: { city: 'Toronto', country: 'Canada', lat: 43.6532, lon: -79.3832 },
  HND: { city: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503 },
  HNL: { city: 'Honolulu', country: 'United States', lat: 21.3069, lon: -157.8583 },
  SFO: { city: 'San Francisco', country: 'United States', lat: 37.7749, lon: -122.4194 },
  SIN: { city: 'Singapore', country: 'Singapore', lat: 1.3521, lon: 103.8198 },
  SYD: { city: 'Sydney', country: 'Australia', lat: -33.8688, lon: 151.2093 },
  AMS: { city: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lon: 4.9041 },
  RTM: { city: 'Rotterdam', country: 'Netherlands', lat: 51.9244, lon: 4.4777 },
  BER: { city: 'Berlin', country: 'Germany', lat: 52.52, lon: 13.405 },
  EZE: { city: 'Buenos Aires', country: 'Argentina', lat: -34.6037, lon: -58.3816 },
  LIS: { city: 'Lisbon', country: 'Portugal', lat: 38.7223, lon: -9.1393 },
  MEX: { city: 'Mexico City', country: 'Mexico', lat: 19.4326, lon: -99.1332 },
  MAD: { city: 'Madrid', country: 'Spain', lat: 40.4168, lon: -3.7038 },
  BOM: { city: 'Mumbai', country: 'India', lat: 19.076, lon: 72.8777 },
  ICN: { city: 'Seoul', country: 'South Korea', lat: 37.5665, lon: 126.978 },
  AKL: { city: 'Auckland', country: 'New Zealand', lat: -36.8485, lon: 174.7633 },
  YVR: { city: 'Vancouver', country: 'Canada', lat: 49.2827, lon: -123.1207 },
};

const SPEED = { air: 850, sea: 115 };
const HANDLING = { air: 4, sea: 8 };
const HUB_DWELL = 6;
const CUSTOMS_DWELL = 14;

const STATUS_META = {
  pending: { label: 'Not yet shipped', tone: 'pending' },
  created: { label: 'Label created', tone: 'pending' },
  pickup: { label: 'Picked up', tone: 'transit' },
  transit: { label: 'In transit', tone: 'transit' },
  customs: { label: 'Customs clearance', tone: 'customs' },
  out: { label: 'Out for delivery', tone: 'transit' },
  delivered: { label: 'Delivered', tone: 'delivered' },
  exception: { label: 'Held · action needed', tone: 'exception' },
};

const TONE_GROUP = {
  pending: 'scheduled',
  transit: 'transit',
  customs: 'transit',
  delivered: 'delivered',
  exception: 'exception',
};

/**
 * timing (relative to the moment the shipment is built):
 *  { kind:'ago',     hours } -> journey finished `hours` ago
 *  { kind:'heldAgo', hours } -> held at customs `hours` ago
 *  { kind:'atNow',   p }     -> fraction of the journey already behind
 *  { kind:'at',      ms }    -> departs at that instant
 */
function segPlan(def) {
  const n = def.path.length;
  const segs = [];
  for (let i = 0; i < n - 1; i++) {
    const a = CITIES[def.path[i]];
    const b = CITIES[def.path[i + 1]];
    const mode = (def.modes && def.modes[i]) || 'air';
    const km = haversineKm(a, b);
    const hours = km / SPEED[mode] + HANDLING[mode];
    const isHub = i + 1 <= n - 2;
    let dwell = isHub ? HUB_DWELL : 0;
    if (def.customsHub === i + 1) dwell += CUSTOMS_DWELL;
    segs.push({ from: def.path[i], to: def.path[i + 1], km, mode, hours, dwell });
  }
  return segs;
}

function buildShipment(def) {
  const segs = segPlan(def);
  const n = def.path.length;
  const ci = def.customsHub;
  const held = def.outcome === 'exception';

  const legCount = held ? ci : n - 1;
  const flown = segs.slice(0, legCount).reduce((s, x) => s + x.hours, 0);
  const dwellHours = segs.slice(0, Math.max(legCount - 1, 0)).reduce((s, x) => s + x.dwell, 0);
  const totalHours = flown + dwellHours;

  const t = def.timing;
  let depart;
  if (def.arriveAt != null) depart = def.arriveAt - totalHours * HOUR;
  else if (t.kind === 'ago' || t.kind === 'heldAgo') depart = Date.now() - t.hours * HOUR - totalHours * HOUR;
  else if (t.kind === 'atNow') depart = Date.now() - t.p * totalHours * HOUR;
  else depart = t.at;

  // Schedule the legs.
  const legs = [];
  let clock = depart;
  for (let i = 0; i < legCount; i++) {
    const s = segs[i];
    const start = clock;
    const end = start + s.hours * HOUR;
    const dwellEnd = end + s.dwell * HOUR;
    clock = dwellEnd;
    legs.push({ ...s, start, end, dwellStart: end, dwellEnd });
  }
  const start = depart;
  const end = legs.length ? legs[legs.length - 1].end : depart;

  // Sample each leg; the point count is proportional to flight time so that the
  // tube's UV stays aligned with elapsed flight time.
  const ptsPerHour = 70 / Math.max(flown, 1);
  let idx = 0;
  for (const leg of legs) {
    const count = Math.max(6, Math.round(leg.hours * ptsPerHour));
    const a = toDir(CITIES[leg.from].lat, CITIES[leg.from].lon);
    const b = toDir(CITIES[leg.to].lat, CITIES[leg.to].lon);
    const dirs = [];
    for (let k = 0; k < count; k++) dirs.push(slerp(a, b, k / (count - 1)));
    leg.dirs = dirs;
    leg.amp = 0.03 + Math.min(0.07, leg.km / 26000);
    leg.range = [idx, idx + count - 1];
    idx += count - 1;
  }

  // Event log.
  const events = [];
  const ev = (when, status, cityIdx, title, note) => events.push({
    t: when, status, cityIdx,
    cityKey: def.path[cityIdx],
    city: CITIES[def.path[cityIdx]].city,
    title, note,
  });
  const segText = (leg) => `${leg.mode === 'sea' ? 'Sea leg' : 'Flight leg'} · ${Math.round(leg.km).toLocaleString('en-US')} km`;

  ev(start - 12 * HOUR, 'created', 0, 'Label created', 'Tracking number activated and label generated');
  ev(start, 'pickup', 0, `Picked up by ${def.carrier}`, `Collected in ${CITIES[def.path[0]].city}`);

  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    const cityIdx = i + 1;
    const dest = CITIES[leg.to];

    if (held && cityIdx === ci) {
      ev(leg.end, 'customs', cityIdx, 'Stopped for customs inspection', `Arrived at the ${dest.city} gateway`);
      ev(leg.end + 2 * HOUR, 'exception', cityIdx, 'Shipment held by customs', def.note);
      break;
    }

    if (cityIdx === n - 1) {
      ev(leg.end - 3 * HOUR, 'out', cityIdx, 'Out for delivery', `Courier dispatched in ${dest.city}`);
      ev(leg.end, 'delivered', cityIdx, 'Delivered', 'Signed for by the recipient');
      break;
    }

    const isCustoms = def.customsHub === cityIdx;
    ev(leg.end, isCustoms ? 'customs' : 'transit', cityIdx,
      isCustoms ? 'Customs clearance in progress' : `Arrived at ${dest.city} facility`,
      isCustoms ? 'Documents verified against the commercial invoice' : segText(leg));
    ev(leg.dwellEnd, 'transit', cityIdx, `Departed ${dest.city}`, segText(legs[i + 1] || leg));
  }

  events.sort((a, b) => a.t - b.t);

  // Admin override: a forced status event replaces everything the schedule
  // would have said after it, so the console can put any wording at any time.
  if (def.force && def.force.at != null) {
    const f = def.force;
    for (let i = events.length - 1; i >= 0; i--) if (events[i].t > f.at) events.splice(i, 1);
    const anchorCityIdx = events.length ? events[events.length - 1].cityIdx : n - 1;
    events.push({
      t: f.at,
      status: f.status,
      cityIdx: anchorCityIdx,
      cityKey: def.path[anchorCityIdx],
      city: CITIES[def.path[anchorCityIdx]].city,
      title: f.title,
      note: f.note || 'Set by the operations team',
      forced: true,
    });
    events.sort((a, b) => a.t - b.t);
  }

  const s = {
    ...def,
    keys: def.path,
    origin: CITIES[def.path[0]],
    originKey: def.path[0],
    dest: CITIES[def.path[n - 1]],
    destKey: def.path[n - 1],
    legs,
    start,
    end,
    events,
    kmPlanned: segs.reduce((sum, x) => sum + x.km, 0),
    mode: (def.modes && def.modes[0]) || 'air',
    admin: !!def.admin,
  };

  // Cycle schedule: after `gapHours` of rest the cycle boundary passes.
  // reanchorList then decides what happens next — procedural fleet packages
  // are retired and replaced by brand-new ones, admin packages start over.
  if (def.force && def.force.at != null &&
      (def.force.status === 'delivered' || def.force.status === 'exception')) {
    s.end = Math.max(s.start, def.force.at);
  }
  const gapH = def.gapHours != null ? def.gapHours : 24;
  s.anchor = s.start;
  s.period = Math.max(1, s.end - s.start) + gapH * HOUR;
  s.k = 0;
  return s;
}

/** Shift every timestamp of a shipment by `delta` ms (its loop cycle moved). */
function shiftTimes(s, delta) {
  s.start += delta;
  s.end += delta;
  for (const leg of s.legs) {
    leg.start += delta;
    leg.end += delta;
    leg.dwellStart += delta;
    leg.dwellEnd += delta;
  }
  for (const e of s.events) e.t += delta;
}

/**
 * Advance each shipment to the loop cycle containing T. Cheap: only shipments
 * whose cycle boundary passed get attention. Procedural fleet packages do not
 * restart — when their journey and rest are over, the slot is handed to a
 * brand-new package (new id, tracking, route and recipient), so the globe
 * always shows 150 *different* parcels. Admin packages loop unchanged.
 * `strip` is set by reanchorAll (the live globe): only the real shipment list
 * may spend a package's care fields — the console re-anchors throwaway
 * display copies and must not touch the stored defs.
 * Returns how many fleet packages were replaced.
 */
function reanchorList(list, T, strip) {
  let replaced = 0;
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    const k = Math.max(0, Math.floor((T - s.anchor) / s.period));
    if (k === s.k) continue;
    if (s.fleet && !s.admin) {
      list[i] = buildShipment(makeFleetDef(nextFleetId()));
      replaced++;
    } else {
      shiftTimes(s, (k - s.k) * s.period);
      s.k = k;
      // A new cycle: any speed-up approval, compressed arrival or forced
      // status is spent. Clear it on the shipment AND in the stored def, so
      // the next syncAdminShipments rebuild does not resurrect it.
      if (strip && (s.arriveAt != null || s.speedRequest != null || s.force != null)) {
        delete s.arriveAt;
        delete s.speedRequest;
        delete s.force;
        stripAdminCare(s.id);
      }
    }
  }
  return replaced;
}

/** Remove care fields (arriveAt / speedRequest / force) from a stored def. */
function stripAdminCare(id) {
  try {
    const list = loadAdminDefs();
    const def = list.find((d) => d.id === id);
    if (!def) return;
    if (def.arriveAt == null && def.speedRequest == null && def.force == null) return;
    delete def.arriveAt;
    delete def.speedRequest;
    delete def.force;
    saveAdminDefs(list);
  } catch { /* storage unavailable — the shipment copy is already clean */ }
}

function reanchorAll(T) {
  return reanchorList(SHIPMENTS, T, true);
}

// ---------------------------------------------------------------------------
// Procedural fleet
// ---------------------------------------------------------------------------

const FLEET_SIZE = 150;

// Ids run GP-2000.. for the initial fleet; every replacement takes the next
// one, so a retired package's identity is never handed out again.
let fleetSerial = 2000 + FLEET_SIZE;
function nextFleetId() {
  const id = `GP-${fleetSerial}`;
  fleetSerial += 1;
  return id;
}

const CARRIER_RULES = [
  { carrier: 'UPS', service: 'Worldwide Express', tracking: () => `1Z9X8Y76${rndDigits(10)}` },
  { carrier: 'UPS', service: 'Standard Export', tracking: () => `1Z9X8Y76${rndDigits(10)}` },
  { carrier: 'FedEx', service: 'International Priority', tracking: () => `${rndDigits(4)} ${rndDigits(4)} ${rndDigits(4)}` },
  { carrier: 'FedEx', service: 'International Economy', tracking: () => `${rndDigits(4)} ${rndDigits(4)} ${rndDigits(4)}` },
  { carrier: 'DHL', service: 'Express Worldwide', tracking: () => `JD${rndDigits(16)}` },
  { carrier: 'DHL', service: 'Economy Select', tracking: () => `${rndDigits(4)} ${rndDigits(4)} ${rndDigits(4)}` },
  { carrier: 'Maersk', service: 'Ocean freight · LCL', tracking: () => `MSKU ${rndDigits(4)} ${rndDigits(3)}`, sea: true },
  { carrier: 'CMA CGM', service: 'Ocean freight · FCL', tracking: () => `CMAU ${rndDigits(4)} ${rndDigits(3)}`, sea: true },
  { carrier: 'USPS', service: 'Priority Mail International', tracking: () => `LZ${rndDigits(9)}US` },
  { carrier: 'Royal Mail', service: 'International Tracked', tracking: () => `${rndDigits(2)}${rndDigits(8)}GB` },
];

const FIRST_NAMES = [
  'Marcus', 'Dana', 'Priya', 'Kenji', 'Eliza', 'Wanjiru', 'Fernanda', 'Sofía', 'Jae-won',
  'Thandi', 'Liam', 'Ana', 'Tomas', 'Ingrid', 'Yuki', 'Omar', 'Chidi', 'Elena', 'Hassan',
  'Mei', 'Luca', 'Ayesha', 'Diego', 'Nadia', 'Pieter', 'Sana', 'Ravi', 'Clara', 'Kofi',
  'Anya', 'João', 'Freya', 'Rafael', 'Leila', 'Sven', 'Maya', 'Andrés', 'Zara', 'Hiroshi',
];
const LAST_NAMES = [
  'Webb', 'Fischer', 'Raghavan', 'Mori', 'Hartley', 'Kamau', 'Ortiz', 'Ramírez', 'Park',
  'Ndlovu', 'Foster', 'Silva', 'Novak', 'Larsen', 'Tanaka', 'Haddad', 'Okafor', 'Petrova',
  'Rahman', 'Chen', 'Rossi', 'Khan', 'Mendez', 'Haddad', 'de Vries', 'Ali', 'Iyer', 'Meyer',
  'Mensah', 'Volkov', 'Costa', 'Berg', 'Torres', 'Nasser', 'Lindqvist', 'Patel', 'Cruz',
];
const NOTES = [
  'Electronics · signature required', 'Documents only · no customs forms',
  'Textiles · commercial invoice attached', 'Photography gear · lithium battery declared',
  'Perishables · cool-chain monitored', 'Coffee samples · delivered to reception',
  'Leather goods · export licence on file', 'Textbooks · delivered to the front desk',
  'Sports equipment · oversized box', 'Ceramics · fragile, handle with care',
  'Spare parts · ordered by the service team', 'Gift · contents under USD 100',
  'Machine parts · oil-free packaging', 'Books and prints · flat box',
  'Clothing · seasonal restock', 'Lab samples · ambient temperature',
  'Toys · battery operated', 'Honey and preserves · sealed jars',
  'Sunglasses · retail display order', 'Circuit boards · anti-static bag',
];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'BRL', 'INR', 'ZAR'];

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fleetRand = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
const pick = (arr) => arr[Math.floor(fleetRand() * arr.length)];
function rndDigits(n) {
  let out = '';
  for (let i = 0; i < n; i++) out += Math.floor(fleetRand() * 10);
  return out;
}

function makeFleetDef(id) {
  const keys = Object.keys(CITIES);
  const shuffled = keys.slice();
  for (let j = shuffled.length - 1; j > 0; j--) {
    const k2 = Math.floor(fleetRand() * (j + 1));
    [shuffled[j], shuffled[k2]] = [shuffled[k2], shuffled[j]];
  }
  const legCount = 1 + Math.floor(fleetRand() * 4); // 2..5 stops
  const path = shuffled.slice(0, legCount + 1);

  const rule = pick(CARRIER_RULES);
  const sea = rule.sea || fleetRand() < 0.10;
  const modes = sea ? path.slice(0, -1).map(() => 'sea') : undefined;

  const def = {
    id,
    fleet: true,
    carrier: rule.carrier,
    tracking: rule.tracking(),
    service: sea && !rule.sea ? 'Ocean freight · FCL' : rule.service,
    recipient: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    weight: Math.round((0.3 + fleetRand() * 40) * 10) / 10,
    pieces: 1 + Math.floor(fleetRand() * 4),
    value: `${pick(CURRENCIES)} ${(100 + Math.floor(fleetRand() * 40) * 25).toLocaleString('en-US')}`,
    path,
    modes,
    note: pick(NOTES),
  };

  if (path.length >= 4 && fleetRand() < 0.35) {
    def.customsHub = 1 + Math.floor(fleetRand() * (path.length - 2));
  }

  const r = fleetRand();
  if (def.customsHub && r < 0.14) {
    def.outcome = 'exception';
    const hours = 4 + Math.floor(fleetRand() * 40);
    def.timing = { kind: 'heldAgo', hours };
    def.gapHours = hours + 6 + Math.floor(fleetRand() * 48);
  } else if (r < 0.16) {
    def.outcome = 'scheduled';
    def.timing = { kind: 'at', at: Date.now() + (13 + Math.floor(fleetRand() * 60)) * HOUR };
  } else if (r < 0.34) {
    def.outcome = 'delivered';
    const hours = 2 + Math.floor(fleetRand() * 40);
    def.timing = { kind: 'ago', hours };
    def.gapHours = hours + 6 + Math.floor(fleetRand() * 48);
  } else {
    def.outcome = 'transit';
    def.timing = { kind: 'atNow', p: 0.03 + fleetRand() * 0.94 };
  }
  return def;
}

// ---------------------------------------------------------------------------
// Fleet assembly + admin packages
// ---------------------------------------------------------------------------

const SHIPMENTS = [];

function loadAdminDefs() {
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveAdminDefs(list) {
  localStorage.setItem(ADMIN_KEY, JSON.stringify(list));
}

/** Build the whole fleet: procedural loopers first, admin packages after. */
function initFleet() {
  SHIPMENTS.length = 0;
  for (let i = 0; i < FLEET_SIZE; i++) SHIPMENTS.push(buildShipment(makeFleetDef(`GP-${2000 + i}`)));
  for (const def of loadAdminDefs()) {
    try {
      const s = buildShipment({ ...def, admin: true });
      SHIPMENTS.push(s);
    } catch (err) {
      console.warn('skipping bad admin package', def && def.id, err);
    }
  }
  reanchorAll(Date.now());
}

/** Re-read admin packages from localStorage, keeping the procedural fleet. */
function syncAdminShipments() {
  for (let i = SHIPMENTS.length - 1; i >= 0; i--) {
    if (SHIPMENTS[i].admin) SHIPMENTS.splice(i, 1);
  }
  for (const def of loadAdminDefs()) {
    try {
      SHIPMENTS.push(buildShipment({ ...def, admin: true }));
    } catch (err) {
      console.warn('skipping bad admin package', def && def.id, err);
    }
  }
  reanchorAll(Date.now());
}

function statusAt(s, T) {
  if (T < s.events[0].t) return 'pending';
  let last = s.events[0];
  for (const e of s.events) {
    if (e.t <= T) last = e;
    else break;
  }
  return last.status;
}

function lastEventAt(s, T) {
  if (T < s.events[0].t) return null;
  let last = null;
  for (const e of s.events) {
    if (e.t <= T) last = e;
    else break;
  }
  return last;
}

function progressAt(s, T) {
  if (s.end <= s.start) return 0;
  return Math.max(0, Math.min(1, (T - s.start) / (s.end - s.start)));
}

/** Leg index + normalized position inside it for a given instant. */
function positionAt(s, T) {
  const legs = s.legs;
  const lastI = legs.length - 1;
  if (T <= legs[0].start) return { leg: 0, u: 0 };
  if (T >= legs[lastI].end) return { leg: lastI, u: 1 };
  for (let i = 0; i <= lastI; i++) {
    const l = legs[i];
    if (T <= l.end) return { leg: i, u: (T - l.start) / (l.end - l.start) };
    if (i < lastI && T < legs[i + 1].start) return { leg: i, u: 1 };
  }
  return { leg: lastI, u: 1 };
}

/** 0..1 position along the whole route (tube UV) for a given instant. */
function uvAt(s, T) {
  const { leg, u } = positionAt(s, T);
  const l = s.legs[leg];
  const [a, b] = l.range;
  const total = s.legs[s.legs.length - 1].range[1];
  return total === 0 ? 0 : (a + u * (b - a)) / total;
}

/** Swap the contents of SHIPMENTS in place so every holder stays valid. */
function replaceShipments(list) {
  SHIPMENTS.length = 0;
  for (const s of list) SHIPMENTS.push(s);
}
