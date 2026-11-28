const DEG = Math.PI / 180;
const R = 1;

/**
 * Equirectangular position on a THREE.SphereGeometry (default UV layout):
 * u = (lon + 180) / 360, image top = north pole.
 */
function toVec3(lat, lon, r = R) {
  const la = lat * DEG;
  const lo = (lon + 180) * DEG;
  const c = Math.cos(la);
  return new THREE.Vector3(
    -r * Math.cos(lo) * c,
    r * Math.sin(la),
    r * Math.sin(lo) * c,
  );
}

/** Unit direction only. */
function toDir(lat, lon) {
  return toVec3(lat, lon, 1);
}

function haversineKm(a, b) {
  const dLat = (b.lat - a.lat) * DEG;
  const dLon = (b.lon - a.lon) * DEG;
  const la1 = a.lat * DEG;
  const la2 = b.lat * DEG;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Spherical interpolation between two unit vectors. */
function slerp(a, b, t, out = new THREE.Vector3()) {
  let dot = a.x * b.x + a.y * b.y + a.z * b.z;
  dot = Math.max(-1, Math.min(1, dot));
  if (dot > 0.9995) {
    out.copy(a).lerp(b, t).normalize();
    return out;
  }
  const theta = Math.acos(dot);
  const s = Math.sin(theta);
  const wa = Math.sin((1 - t) * theta) / s;
  const wb = Math.sin(t * theta) / s;
  out.set(a.x * wa + b.x * wb, a.y * wa + b.y * wb, a.z * wa + b.z * wb);
  return out.normalize();
}

/**
 * Radius profile along a leg: elevated arc that returns to the base at both ends.
 * @param {number} u 0..1 along the leg
 * @param {number} amp bulge height
 * @param {number} base resting height above the sphere
 */
function arcRadius(u, amp, base = 0.022) {
  return R + base + amp * Math.sin(Math.PI * u);
}
