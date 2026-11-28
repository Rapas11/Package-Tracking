function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fractal value noise as a grayscale canvas, roughly 0..255. */
function fbm(w, h, { octaves = 5, base = 6, seed = 1, gain = 0.5 } = {}) {
  const out = makeCanvas(w, h);
  const g = out.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  const rand = rng(seed);
  let amp = 1;
  let sum = 0;
  g.globalCompositeOperation = 'lighter';
  for (let o = 0; o < octaves; o++) {
    const cw = Math.max(2, Math.round(base * Math.pow(2, o)));
    const ch = Math.max(2, Math.round((cw * h) / w));
    const tmp = makeCanvas(cw, ch);
    const tg = tmp.getContext('2d');
    const img = tg.createImageData(cw, ch);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (rand() * 255) | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    tg.putImageData(img, 0, 0);
    g.globalAlpha = amp;
    g.drawImage(tmp, 0, 0, w, h);
    sum += amp;
    amp *= gain;
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply';
  const v = Math.max(1, Math.round(255 / sum));
  g.fillStyle = `rgb(${v},${v},${v})`;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  return out;
}

/** Rough biome colour for a latitude — bands, mottled later by noise. */
function landRGB(lat) {
  const a = Math.abs(lat);
  if (lat < -62) return [236, 243, 248]; // Antarctica
  if (a >= 78) return [242, 247, 251];
  if (a >= 68) return [226, 235, 242]; // ice edge
  if (a >= 60) return [172, 187, 172]; // tundra
  if (a >= 50) return [48, 92, 56]; // boreal
  if (a >= 40) return [56, 112, 60]; // temperate
  if (a >= 32) return [128, 140, 74]; // steppe
  if (a >= 20) return [206, 168, 96]; // desert
  if (a >= 10) return [92, 138, 62]; // savanna
  return [36, 108, 56]; // rainforest
}

/** A tiny vertical strip of biome colours, upscaled for smooth bands. */
function biomeStrip(height) {
  const c = makeCanvas(4, height);
  const g = c.getContext('2d');
  for (let y = 0; y < height; y++) {
    const lat = 90 - ((y + 0.5) / height) * 180;
    const [r, gg, b] = landRGB(lat);
    g.fillStyle = `rgb(${r},${gg},${b})`;
    g.fillRect(0, y, 4, 1);
  }
  return c;
}

/**
 * Renders the world atlas into the texture set the globe needs:
 * albedo (biome-coloured land, deep ocean, coast glow),
 * bump (terrain relief), roughness (shiny ocean, matte land)
 * and a cloud-density map for a translucent cloud shell.
 */
function buildEarthMaps({ width = 2048, height = 1024 } = {}) {
  const topo = window.WORLD_TOPO;
  if (!topo) throw new Error('world atlas missing — assets/world-data.js did not load');
  const fc = topojson.feature(topo, topo.objects.countries);

  // --- shared land silhouette, white on transparent ---
  const mask = makeCanvas(width, height);
  const mg = mask.getContext('2d');
  const offsetX = (lon, dx) => ((lon + 180) / 360) * width + dx;
  const offsetY = (lat) => ((90 - lat) / 180) * height;
  const shifts = [-width, 0, width];

  /** Trace a ring, unwrapping across the antimeridian. */
  function trace(ctx, ring, dx) {
    let prev = null;
    let started = false;
    for (let i = 0; i < ring.length; i++) {
      let lon = ring[i][0];
      if (prev !== null) {
        while (lon - prev > 180) lon -= 360;
        while (lon - prev < -180) lon += 360;
      }
      prev = lon;
      const x = offsetX(lon, dx);
      const y = offsetY(ring[i][1]);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function fillLand(ctx, style) {
    ctx.fillStyle = style;
    for (const f of fc.features) {
      const geom = f.geometry;
      if (!geom) continue;
      const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
      for (const poly of polys) {
        for (const dx of shifts) {
          ctx.beginPath();
          for (const ring of poly) trace(ctx, ring, dx);
          ctx.fill('evenodd');
        }
      }
    }
  }

  fillLand(mg, '#ffffff');

  // --- land layer: biome bands + noise mottling, then cut to the mask ---
  const land = makeCanvas(width, height);
  const lg = land.getContext('2d');
  lg.imageSmoothingEnabled = true;
  lg.drawImage(biomeStrip(height), 0, 0, width, height);
  const landNoise = fbm(width, height, { octaves: 6, base: 8, seed: 17 });
  lg.globalCompositeOperation = 'overlay';
  lg.globalAlpha = 0.35;
  lg.drawImage(landNoise, 0, 0);
  lg.globalAlpha = 1;
  lg.globalCompositeOperation = 'multiply';
  lg.globalAlpha = 0.45;
  lg.drawImage(fbm(width, height, { octaves: 5, base: 24, seed: 91 }), 0, 0);
  lg.globalAlpha = 1;
  lg.globalCompositeOperation = 'destination-in';
  lg.drawImage(mask, 0, 0);
  lg.globalCompositeOperation = 'source-over';

  // --- albedo ---
  const canvas = makeCanvas(width, height);
  const g = canvas.getContext('2d');

  const sea = g.createLinearGradient(0, 0, 0, height);
  sea.addColorStop(0, '#0a1f38');
  sea.addColorStop(0.5, '#0e3557');
  sea.addColorStop(1, '#0a1f38');
  g.fillStyle = sea;
  g.fillRect(0, 0, width, height);

  // Depth patches: large-scale noise lightens/darkens the open ocean.
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.5;
  g.drawImage(fbm(width, height, { octaves: 5, base: 4, seed: 5 }), 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';

  // Graticule, under the land so it only reads across water.
  g.strokeStyle = 'rgba(80, 150, 235, 0.10)';
  g.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * width;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(width, y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(95, 170, 255, 0.20)';
  g.beginPath();
  g.moveTo(0, height / 2);
  g.lineTo(width, height / 2);
  g.stroke();

  g.drawImage(land, 0, 0);

  // Polar sea ice, soft-edged, over land and water alike.
  const iceTop = g.createLinearGradient(0, 0, 0, height * 0.14);
  iceTop.addColorStop(0, 'rgba(240, 247, 252, 0.96)');
  iceTop.addColorStop(1, 'rgba(240, 247, 252, 0)');
  g.fillStyle = iceTop;
  g.fillRect(0, 0, width, height * 0.14);
  const iceBot = g.createLinearGradient(0, height, 0, height * 0.86);
  iceBot.addColorStop(0, 'rgba(240, 247, 252, 0.98)');
  iceBot.addColorStop(1, 'rgba(240, 247, 252, 0)');
  g.fillStyle = iceBot;
  g.fillRect(0, height * 0.86, width, height * 0.14);

  // Wide soft coastline, then a crisp bright edge.
  for (const pass of [
    { w: 5, color: 'rgba(45, 130, 250, 0.30)' },
    { w: 1.3, color: 'rgba(165, 228, 255, 0.80)' },
  ]) {
    g.lineWidth = pass.w;
    g.strokeStyle = pass.color;
    g.lineJoin = 'round';
    for (const f of fc.features) {
      const geom = f.geometry;
      if (!geom) continue;
      const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
      for (const poly of polys) {
        for (const dx of shifts) {
          g.beginPath();
          trace(g, poly[0], dx);
          g.stroke();
        }
      }
    }
  }

  // --- bump: relief only on land, flat ocean ---
  const bump = makeCanvas(width, height);
  const bg = bump.getContext('2d');
  bg.fillStyle = '#000';
  bg.fillRect(0, 0, width, height);
  bg.drawImage(fbm(width, height, { octaves: 6, base: 10, seed: 7 }), 0, 0);
  bg.globalCompositeOperation = 'destination-in';
  bg.drawImage(mask, 0, 0);

  // --- roughness: ocean glossy, land matte ---
  const rough = makeCanvas(width, height);
  const rg = rough.getContext('2d');
  rg.fillStyle = 'rgb(96,96,96)';
  rg.fillRect(0, 0, width, height);
  rg.drawImage(mask, 0, 0);

  // --- cloud density: fbm, contrast-boosted, modulated by latitude bands ---
  const clouds = fbm(width, height, { octaves: 6, base: 5, seed: 21 });
  const cg = clouds.getContext('2d');
  cg.globalCompositeOperation = 'multiply';
  cg.drawImage(clouds, 0, 0);
  cg.drawImage(clouds, 0, 0);
  const band = makeCanvas(4, height);
  const bandG = band.getContext('2d');
  for (let y = 0; y < height; y++) {
    const a = Math.abs(90 - ((y + 0.5) / height) * 180);
    // ITCZ and the storm tracks belt cloudier, the horse latitudes clearer.
    const v = Math.round(
      90 + 80 * Math.exp(-Math.pow((a - 6) / 12, 2)) + 60 * Math.exp(-Math.pow((a - 58) / 18, 2))
        - 55 * Math.exp(-Math.pow((a - 27) / 12, 2)),
    );
    const c = Math.max(30, Math.min(255, v));
    bandG.fillStyle = `rgb(${c},${c},${c})`;
    bandG.fillRect(0, y, 4, 1);
  }
  cg.drawImage(band, 0, 0, width, height);
  cg.globalCompositeOperation = 'source-over';

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.anisotropy = 4;

  const cloudMap = new THREE.CanvasTexture(clouds);
  cloudMap.anisotropy = 4;

  return { map, bumpMap, roughnessMap, cloudMap };
}
