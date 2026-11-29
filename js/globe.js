const GROUP_COLOR = {
  transit: new THREE.Color('#35e0ff'),
  delivered: new THREE.Color('#3ddc97'),
  exception: new THREE.Color('#ff4d6d'),
  scheduled: new THREE.Color('#8b6bff'),
};

const V = {
  vertex: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragment: /* glsl */ `
    uniform float uProgress;
    uniform float uOpacity;
    uniform float uBoost;
    uniform vec3 uColor;
    uniform vec3 uHead;
    varying vec2 vUv;
    void main() {
      if (vUv.x > uProgress) discard;
      float head = smoothstep(uProgress - 0.05, uProgress, vUv.x);
      float tail = 1.0 - smoothstep(0.0, 0.12, vUv.x);
      vec3 c = mix(uColor, uHead, head);
      float a = uOpacity * (0.75 + 1.25 * head + 0.35 * tail) * (1.0 + uBoost * 1.6);
      gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
      if (gl_FragColor.a < 0.01) discard;
    }`,
};

/** Build a tube around a polyline with UV.x tracking the input index. */
function buildTubeGeometry(points, radius, radial = 6) {
  const N = points.length;
  const tan = [];
  for (let i = 0; i < N; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(N - 1, i + 1)];
    tan.push(new THREE.Vector3().subVectors(b, a).normalize());
  }

  const normals = [];
  const binormals = [];
  let n = new THREE.Vector3(0, 0, 1).cross(tan[0]);
  if (n.lengthSq() < 1e-8) n.set(1, 0, 0).cross(tan[0]);
  if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
  n.normalize();
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3();

  for (let i = 0; i < N; i++) {
    if (i > 0) {
      axis.crossVectors(tan[i - 1], tan[i]);
      if (axis.lengthSq() > 1e-14) {
        axis.normalize();
        const ang = Math.acos(Math.max(-1, Math.min(1, tan[i - 1].dot(tan[i]))));
        q.setFromAxisAngle(axis, ang);
        n.applyQuaternion(q);
      }
    }
    n.sub(tan[i].clone().multiplyScalar(n.dot(tan[i])));
    if (n.lengthSq() < 1e-12) n.set(0, 1, 0);
    n.normalize();
    normals.push(n.clone());
    binormals.push(new THREE.Vector3().crossVectors(tan[i], n).normalize());
  }

  const stride = radial + 1;
  const pos = new Float32Array(N * stride * 3);
  const uv = new Float32Array(N * stride * 2);
  const idx = [];
  const p = new THREE.Vector3();

  for (let i = 0; i < N; i++) {
    const c = points[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      p.copy(c)
        .addScaledVector(normals[i], ca * radius)
        .addScaledVector(binormals[i], sa * radius);
      const o = (i * stride + j) * 3;
      pos[o] = p.x;
      pos[o + 1] = p.y;
      pos[o + 2] = p.z;
      const t = (i * stride + j) * 2;
      uv[t] = i / (N - 1);
      uv[t + 1] = j / radial;
    }
  }
  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function softDotTexture() {
  const s = 96;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLabelSprite(text) {
  const padX = 26;
  const font = '600 60px system-ui, -apple-system, sans-serif';
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const tw = probe.measureText(text).width;
  const w = Math.ceil(tw + padX * 2);
  const h = 104;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const r = 34;
  g.fillStyle = 'rgba(5, 11, 24, 0.86)';
  g.strokeStyle = 'rgba(53, 224, 255, 0.85)';
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(2, 20, w - 4, h - 40, r);
  g.fill();
  g.stroke();
  g.fillStyle = '#e6f6ff';
  g.fillText(text, w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  const worldH = 0.085;
  sprite.scale.set(worldH * (w / h), worldH, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function addStars(scene) {
  const n = 1400;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r = 60;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = r * s * Math.cos(th);
    pos[i * 3 + 1] = r * u;
    pos[i * 3 + 2] = r * s * Math.sin(th);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.22, sizeAttenuation: true, color: 0xcfe2ff,
    transparent: true, opacity: 0.8, depthWrite: false, fog: false,
  });
  scene.add(new THREE.Points(geo, mat));
}

function addAtmosphere(scene) {
  const geo = new THREE.SphereGeometry(1.075, 72, 48);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#3ea6ff') }, uPower: { value: 3.2 } },
    vertexShader: `
      varying vec3 vN;
      void main(){ vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uPower; varying vec3 vN;
      void main(){
        float d = abs(vN.z);
        float i = pow(clamp(1.0 - d, 0.0, 1.0), uPower);
        gl_FragColor = vec4(uColor, 1.0) * i * 0.9;
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  scene.add(new THREE.Mesh(geo, mat));
}

/**
 * Fresnel rim seen from outside the planet: brightest where the surface
 * turns away from the camera, so the sphere reads as a lit ball.
 */
function addOuterGlow(scene) {
  const geo = new THREE.SphereGeometry(1.16, 72, 48);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#2f7fe8') },
      uInner: { value: new THREE.Color('#7fd0ff') },
    },
    vertexShader: `
      varying vec3 vN; varying vec3 vV;
      void main(){
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform vec3 uInner;
      varying vec3 vN; varying vec3 vV;
      void main(){
        float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.6);
        vec3 c = mix(uColor, uInner, f);
        gl_FragColor = vec4(c, f * 0.85);
      }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
  });
  scene.add(new THREE.Mesh(geo, mat));
}

function dirToSpherical(dir, radius) {
  const phi = Math.acos(Math.max(-1, Math.min(1, dir.y)));
  const theta = Math.atan2(dir.x, dir.z);
  return new THREE.Spherical(radius, phi, theta);
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function createGlobe({ canvas, earthMaps, shipments, dotTexture }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 200);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.75;
  controls.minDistance = 1.45;
  controls.maxDistance = 6.5;
  controls.minPolarAngle = 0.22;
  controls.maxPolarAngle = Math.PI - 0.22;

  // Frame the whole globe: on narrow (portrait) screens pull back so the
  // horizontal field of view fits the sphere; wide screens keep the default.
  const vw = canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 1;
  const vh = canvas.clientHeight || (canvas.parentElement && canvas.parentElement.clientHeight) || 1;
  const halfTan = Math.tan((camera.fov * Math.PI) / 360);
  const dist = Math.max(3.05, Math.min(6.2, 1.06 / (halfTan * (vw / vh))));
  const initial = dirToSpherical(toDir(24, 30), dist);
  camera.position.setFromSpherical(initial);
  camera.lookAt(0, 0, 0);
  controls.update();

  addStars(scene);
  addAtmosphere(scene);
  addOuterGlow(scene);

  // Sun from the upper left, so the terminator crosses the visible face and
  // the sphere reads as lit rather than flat.
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.7);
  sun.position.set(3.4, 4.6, 2.2);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x2f4c76, 0.5));
  // Cool fill from the dark side keeps the night hemisphere legible.
  const fill = new THREE.DirectionalLight(0x2c4f86, 0.5);
  fill.position.set(2.6, -1.2, -2.2);
  scene.add(fill);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.MeshStandardMaterial({
      map: earthMaps.map,
      bumpMap: earthMaps.bumpMap,
      bumpScale: 0.9,
      roughnessMap: earthMaps.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.0,
    }),
  );
  scene.add(earth);

  // Thin cloud shell, drifting slowly over the surface — kept faint so the
  // continents and the routes stay crisp.
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.012, 72, 48),
    new THREE.MeshStandardMaterial({
      alphaMap: earthMaps.cloudMap,
      color: 0xc4d8f2,
      transparent: true,
      opacity: 0.16,
      roughness: 1,
      metalness: 0,
      depthWrite: false,
    }),
  );
  scene.add(clouds);

  // --- nodes (every city the network touches) ---
  const nodeMat = new THREE.PointsMaterial({
    size: 7 * renderer.getPixelRatio(),
    sizeAttenuation: false,
    map: dotTexture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.05,
  });
  let nodeKeys = [];
  let nodeGeo = null;
  let nodePoints = null;

  function buildNodes(list) {
    if (nodePoints) {
      scene.remove(nodePoints);
      nodeGeo.dispose();
    }
    nodeKeys = [];
    for (const s of list) for (const k of s.keys) if (!nodeKeys.includes(k)) nodeKeys.push(k);
    nodeGeo = new THREE.BufferGeometry();
    const nodePos = new Float32Array(nodeKeys.length * 3);
    const nodeCol = new Float32Array(nodeKeys.length * 3);
    nodeKeys.forEach((k, i) => {
      const city = CITIES[k];
      const p = toVec3(city.lat, city.lon, 1.004);
      nodePos[i * 3] = p.x;
      nodePos[i * 3 + 1] = p.y;
      nodePos[i * 3 + 2] = p.z;
      nodeCol[i * 3] = 0.2;
      nodeCol[i * 3 + 1] = 0.36;
      nodeCol[i * 3 + 2] = 0.72;
    });
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeCol, 3));
    nodePoints = new THREE.Points(nodeGeo, nodeMat);
    scene.add(nodePoints);
  }
  buildNodes(shipments);

  // --- routes ---
  let routes = [];

  function buildRoutes(list) {
    for (const r of routes) {
      scene.remove(r.planned, r.flow, r.marker);
      r.planned.geometry.dispose();
      r.planned.material.dispose();
      r.flow.geometry.dispose();
      r.flow.material.dispose();
      r.marker.material.dispose();
    }
    routes = list.map((s) => {
    const pts = [];
    for (let li = 0; li < s.legs.length; li++) {
      const leg = s.legs[li];
      const from = li === 0 ? 0 : 1;
      for (let k = from; k < leg.dirs.length; k++) {
        const u = k / (leg.dirs.length - 1);
        pts.push(leg.dirs[k].clone().multiplyScalar(arcRadius(u, leg.amp)));
      }
    }
    const geoA = buildTubeGeometry(pts, 0.0016, 5);
    const geoB = buildTubeGeometry(pts, 0.0034, 6);

    const planned = new THREE.Mesh(geoA, new THREE.MeshBasicMaterial({
      color: 0x2a4a7a, transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }));

    const flow = new THREE.Mesh(geoB, new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uOpacity: { value: 0.95 },
        uBoost: { value: 0 },
        uColor: { value: new THREE.Color('#35e0ff') },
        uHead: { value: new THREE.Color('#ffffff') },
      },
      vertexShader: V.vertex,
      fragmentShader: V.fragment,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));

    const marker = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dotTexture, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: 0xffffff,
    }));
    marker.scale.setScalar(0.075);
    marker.renderOrder = 15;

    scene.add(planned, flow, marker);
    return { s, planned, flow, marker, pts };
    });
  }
  buildRoutes(shipments);

  // --- selection labels ---
  let labelGroup = new THREE.Group();
  scene.add(labelGroup);

  // --- camera animation ---
  let anim = null;
  controls.addEventListener('start', () => { anim = null; });

  function focus(s, duration = 900) {
    const c = new THREE.Vector3();
    for (const leg of s.legs) for (const d of leg.dirs) c.add(d);
    if (c.lengthSq() < 1e-6) c.copy(toDir(s.origin.lat, s.origin.lon));
    c.normalize();
    const target = dirToSpherical(c, 2.75);
    const from = camera.position.clone();
    const fromSph = new THREE.Spherical().setFromVector3(from);
    let dTheta = target.theta - fromSph.theta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;
    anim = {
      from: fromSph,
      to: target,
      dTheta,
      t0: performance.now(),
      dur: duration,
    };
  }

  function rebuildLabels(s) {
    scene.remove(labelGroup);
    labelGroup.traverse((o) => {
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    labelGroup = new THREE.Group();
    const a = makeLabelSprite(`${s.originKey} · ${s.origin.city}`);
    const b = makeLabelSprite(`${s.destKey} · ${s.dest.city}`);
    a.position.copy(toVec3(s.origin.lat, s.origin.lon, 1.05));
    b.position.copy(toVec3(s.dest.lat, s.dest.lon, 1.05));
    a.position.y += 0.07;
    b.position.y += 0.07;
    labelGroup.add(a, b);
    scene.add(labelGroup);
  }

  // --- state ---
  let selectedId = null;
  let currentTime = 0;

  function pointOnLeg(leg, u) {
    const count = leg.dirs.length;
    const x = Math.max(0, Math.min(1, u)) * (count - 1);
    const k = Math.min(count - 2, Math.floor(x));
    const f = x - k;
    const dir = leg.dirs[k].clone().lerp(leg.dirs[k + 1], f).normalize();
    return dir.multiplyScalar(arcRadius(u, leg.amp));
  }

  function update(T) {
    currentTime = T;
    const col = new THREE.Color();
    for (const r of routes) {
      const s = r.s;
      const status = statusAt(s, T);
      const group = TONE_GROUP[STATUS_META[status].tone] || 'scheduled';
      col.copy(GROUP_COLOR[group] || GROUP_COLOR.scheduled);

      r.planned.material.color.copy(col).multiplyScalar(0.42);
      r.flow.material.uniforms.uColor.value.copy(col);
      r.flow.material.uniforms.uProgress.value = uvAt(s, T);
      const isSel = s.id === selectedId;
      r.flow.material.uniforms.uBoost.value = isSel ? 1 : 0;
      r.flow.material.uniforms.uOpacity.value = isSel ? 1 : 0.7;

      const pos = positionAt(s, T);
      const leg = s.legs[pos.leg];
      const p = pointOnLeg(leg, pos.u);
      r.marker.position.copy(p);
      const visible = T >= s.start && (s.outcome === 'exception' || T < s.end);
      r.marker.visible = visible;
      r.marker.material.color.copy(col);
      r.marker.scale.setScalar(isSel ? 0.13 : 0.075);
      r.marker.material.opacity = isSel ? 1 : 0.9;
    }

    // node highlight for the selected route
    const sel = shipments.find((s) => s.id === selectedId);
    const colAttr = nodeGeo.getAttribute('color');
    nodeKeys.forEach((k, i) => {
      const on = sel && sel.keys.includes(k);
      colAttr.setXYZ(i, on ? 0.45 : 0.2, on ? 0.92 : 0.36, on ? 1 : 0.72);
    });
    colAttr.needsUpdate = true;
  }

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(routes.map((r) => r.marker).filter((m) => m.visible), false);
    if (!hits.length) return null;
    const m = hits[0].object;
    const r = routes.find((x) => x.marker === m);
    return r ? r.s.id : null;
  }

  function select(id, { fly = true } = {}) {
    selectedId = id;
    const s = shipments.find((x) => x.id === id);
    if (s) {
      rebuildLabels(s);
      if (fly) focus(s);
    } else {
      scene.remove(labelGroup);
      labelGroup.traverse((o) => {
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
      labelGroup = new THREE.Group();
      scene.add(labelGroup);
    }
    update(currentTime);
  }

  /**
   * Rebuild nodes and routes after the shipment list changes (admin API).
   * The list is mutated in place, so the `shipments` binding stays current.
   */
  function setShipments() {
    buildNodes(shipments);
    buildRoutes(shipments);
    if (selectedId && !shipments.find((s) => s.id === selectedId)) {
      select(null);
    } else if (selectedId) {
      const s = shipments.find((x) => x.id === selectedId);
      if (s) rebuildLabels(s);
    }
    update(currentTime);
  }

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => resize());
    ro.observe(canvas.parentElement || canvas);
  }
  window.addEventListener('resize', resize);
  resize();

  let lastFrame = performance.now();

  function render() {
    resize();
    const t = performance.now();
    clouds.rotation.y += (t - lastFrame) * 0.0000075;
    lastFrame = t;
    if (anim) {
      const k = Math.min(1, (performance.now() - anim.t0) / anim.dur);
      const e = easeInOut(k);
      const s = new THREE.Spherical(
        anim.from.radius + (anim.to.radius - anim.from.radius) * e,
        anim.from.phi + (anim.to.phi - anim.from.phi) * e,
        anim.from.theta + anim.dTheta * e,
      );
      camera.position.setFromSpherical(s);
      if (k >= 1) anim = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }

  function dispose() {
    if (ro) ro.disconnect();
    window.removeEventListener('resize', resize);
    controls.dispose();
    renderer.dispose();
  }

  return { scene, camera, controls, renderer, render, update, resize, pick, select, focus, setShipments, dispose, canvas };
}
