(() => {
  const canvas = document.getElementById("pipeline-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const mapZone = document.getElementById("signal-map-zone");
  const tooltip = document.getElementById("map-tooltip");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const trexPts = Array.isArray(window.TREX_POINTS) ? window.TREX_POINTS : [];
  const trexAspect = typeof window.TREX_ASPECT === "number" ? window.TREX_ASPECT : 0.4482;

  const isMobileInit = window.innerWidth < 768;
  const COUNT = isMobileInit ? 1180 : 2400;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let paused = false;
  let time = 0;
  let dbAngle = 0;
  let blinkTimer = 0;
  let pointerX = width * 0.5;
  let pointerY = height * 0.5;
  let smoothPX = width * 0.5;
  let smoothPY = height * 0.5;
  let pointerStrength = 0;
  let pointerActive = false;
  let hoveredCity = null;
  let activeRingIdx = -1;
  let activeDbGroup = -1; // 0..3 -> maps to tiers inside the 9-tier cylinder

  const palette = {
    ink: "#e8eae6",
    fog: "#949c91",
    accent: "#7ce362",
    isDark: true
  };

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    palette.ink = cs.getPropertyValue("--ink").trim() || "#e8eae6";
    palette.fog = cs.getPropertyValue("--fog").trim() || "#949c91";
    palette.accent = cs.getPropertyValue("--accent").trim() || "#7ce362";
    palette.isDark = document.documentElement.classList.contains("dark");
  }

  // Fewer, larger, calmer raw log tokens floating slowly beside Chapter 2's 3D funnel
  const RAW_TOKENS = [
    "GET /tracks",
    "0x1A tcp",
    "row_482",
    "dup: true",
    "243000ms"
  ].map((text, idx) => ({
    text,
    phase: idx / 5,
    angleOffset: (idx / 5) * Math.PI * 2,
    speed: 0.032
  }));

  // Continental polygons [lon, lat] for the dense World Signal Map
  const LAND_POLYS = [
    [[-168, 66], [-140, 70], [-125, 68], [-110, 70], [-95, 68], [-82, 62], [-66, 56], [-56, 50], [-65, 44], [-75, 36], [-80, 26], [-85, 29], [-92, 26], [-97, 22], [-90, 20], [-84, 14], [-80, 9], [-88, 13], [-104, 19], [-112, 28], [-120, 34], [-124, 44], [-132, 54], [-148, 60], [-164, 58]],
    [[-52, 62], [-42, 60], [-24, 68], [-22, 78], [-38, 82], [-56, 78], [-60, 70]],
    [[-79, 9], [-66, 10], [-52, 4], [-36, -6], [-38, -16], [-44, -24], [-54, -34], [-64, -44], [-68, -55], [-74, -48], [-72, -32], [-72, -18], [-81, -6], [-78, 2]],
    [[-10, 36], [-9, 43], [-2, 48], [6, 52], [10, 56], [4, 61], [12, 68], [26, 70], [42, 66], [44, 54], [38, 46], [28, 42], [22, 38], [16, 40], [10, 44], [2, 42]],
    [[-9, 52], [-6, 58], [1, 56], [2, 51], [-5, 50]],
    [[-16, 14], [-12, 28], [-4, 35], [10, 36], [24, 32], [34, 30], [40, 16], [50, 12], [44, -4], [36, -18], [28, -32], [18, -34], [14, -22], [12, -8], [4, 4], [-8, 5], [-16, 10]],
    [[26, 42], [42, 44], [48, 54], [44, 66], [68, 70], [98, 72], [134, 70], [166, 66], [170, 58], [150, 54], [142, 44], [130, 38], [122, 32], [120, 22], [108, 18], [104, 10], [96, 16], [88, 22], [78, 8], [72, 20], [62, 24], [54, 18], [42, 14], [36, 28], [34, 36]],
    [[130, 32], [134, 35], [141, 41], [145, 44], [142, 37], [137, 33]],
    [[120, 18], [123, 14], [126, 8], [123, 7], [120, 13]],
    [[114, -22], [122, -16], [136, -12], [146, -18], [152, -26], [150, -36], [140, -38], [128, -34], [116, -34], [114, -26]]
  ];

  const CITIES = [
    { id: "naga", name: "Naga City, PH", short: "Naga", coords: "13.62° N, 123.19° E", lon: 123.19, lat: 13.62, anchor: true },
    { id: "tokyo", name: "Tokyo, JP", short: "Tokyo", coords: "35.68° N, 139.69° E", lon: 139.69, lat: 35.68 },
    { id: "sg", name: "Singapore, SG", short: "Singapore", coords: "1.35° N, 103.82° E", lon: 103.82, lat: 1.35 },
    { id: "syd", name: "Sydney, AU", short: "Sydney", coords: "33.87° S, 151.21° E", lon: 151.21, lat: -33.87 },
    { id: "mum", name: "Mumbai, IN", short: "Mumbai", coords: "19.08° N, 72.88° E", lon: 72.88, lat: 19.08 },
    { id: "fra", name: "Frankfurt, DE", short: "Frankfurt", coords: "50.11° N, 8.68° E", lon: 8.68, lat: 50.11 },
    { id: "lon", name: "London, UK", short: "London", coords: "51.51° N, 0.13° W", lon: -0.13, lat: 51.51 },
    { id: "sfo", name: "San Francisco, US", short: "San Francisco", coords: "37.77° N, 122.42° W", lon: -122.42, lat: 37.77 },
    { id: "nyc", name: "New York, US", short: "New York", coords: "40.71° N, 74.01° W", lon: -74.01, lat: 40.71 },
    { id: "sao", name: "São Paulo, BR", short: "São Paulo", coords: "23.55° S, 46.63° W", lon: -46.63, lat: -23.55 }
  ];

  function pointInPoly(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      if (((yi > lat) !== (yj > lat)) && (lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  const WORLD_UV = [];
  (function sampleWorldUV() {
    const cols = 102;
    const rows = 48;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = (c + 0.5) / cols;
        const v = (r + 0.5) / rows;
        const lon = u * 355 - 175;
        const lat = 78 - v * (78 + 58);
        for (let k = 0; k < LAND_POLYS.length; k++) {
          if (pointInPoly(lon, lat, LAND_POLYS[k])) {
            WORLD_UV.push([u, v]);
            break;
          }
        }
      }
    }
  })();

  function getMapBox() {
    const isMobile = width < 720;
    const w = Math.min(width - (isMobile ? 28 : 84), 1160);
    const h = Math.min(height * (isMobile ? 0.36 : 0.42), w * 0.41);
    return { x: (width - w) * 0.5, y: isMobile ? height * 0.26 : height * 0.27, w, h };
  }

  function projectCity(lon, lat, box) {
    return {
      x: box.x + ((lon + 175) / 355) * box.w,
      y: box.y + ((78 - lat) / (78 + 58)) * box.h
    };
  }

  const particles = Array.from({ length: COUNT }, (_, i) => ({
    x: width * (0.2 + Math.random() * 0.6),
    y: height * (0.15 + Math.random() * 0.55),
    vx: 0,
    vy: 0,
    stiffness: 28 + (i % 7) * 2.4,
    damping: 0.855,
    phase: Math.random() * Math.PI * 2,
    driftSpeed: 0.7 + Math.random() * 1.1,
    u: i / COUNT,
    theta: (i * 2.399963) % (Math.PI * 2),
    v: ((i * 11) % COUNT) / COUNT,
    band: i % 5
  }));

  let dinoTargets = [];
  let worldTargets = [];

  function buildStaticTargets() {
    const isMobile = width < 980;
    // Full-bleed poster scale roaring T-Rex centered high across the hero viewport
    const boxW = isMobile ? Math.min(width * 0.94, 460) : Math.min(width * 0.78, 980);
    const boxH = boxW * trexAspect;
    const originX = (width - boxW) * 0.5;
    const originY = isMobile
      ? Math.max(88, (height * 0.58 - boxH) * 0.5 + 48)
      : Math.max(82, (height * 0.72 - boxH) * 0.5 + 46);

    dinoTargets = Array.from({ length: COUNT }, (_, i) => {
      if (trexPts.length > 0) {
        const isOutline = i < trexPts.length;
        const srcIdx = isOutline
          ? i
          : Math.floor(((i - trexPts.length) / Math.max(1, COUNT - trexPts.length)) * trexPts.length);
        const [nx, ny] = trexPts[srcIdx];
        const isGround = ny > trexAspect - 0.025;
        const isJaw = nx > 0.87 && ny < 0.24;
        const isEyeZone = nx > 0.835 && nx < 0.875 && ny > 0.04 && ny < 0.085;
        const isBackRidge = nx > 0.2 && nx < 0.8 && ny < 0.17;
        const echoX = isOutline ? 0 : Math.sin(i * 1.7) * 6.5;
        const echoY = isOutline ? 0 : Math.cos(i * 2.1) * 6.5;
        return {
          x: originX + nx * boxW + echoX,
          y: originY + ny * boxW + echoY,
          accent: isJaw || isEyeZone || isBackRidge || (isGround && i % 2 === 0),
          eye: isEyeZone,
          dim: !isOutline,
          size: isEyeZone ? 2.7 : isGround ? 1.6 : isOutline ? 2.05 : 1.18,
          u: nx
        };
      }
      const a = (i / COUNT) * Math.PI * 2;
      return { x: width * 0.5 + Math.cos(a) * 180, y: height * 0.4 + Math.sin(a) * 80, accent: i % 10 === 0, eye: false, dim: false, size: 1.9, u: i / COUNT };
    });

    const mb = getMapBox();
    worldTargets = Array.from({ length: COUNT }, (_, i) => {
      const uv = WORLD_UV[Math.floor((i / COUNT) * WORLD_UV.length)];
      return {
        x: mb.x + uv[0] * mb.w,
        y: mb.y + uv[1] * mb.h,
        accent: false,
        eye: false,
        dim: false,
        size: isMobile ? 1.5 : 1.95,
        u: uv[0]
      };
    });
  }

  // Maps hovered stack group (0=Languages, 1=Frontend, 2=Backend, 3=Tooling) to cylinder tiers
  function tierMatchesGroup(tier, group) {
    if (group === 0) return tier <= 1;
    if (group === 1) return tier === 2 || tier === 3;
    if (group === 2) return tier === 4 || tier === 5 || tier === 6;
    if (group === 3) return tier >= 7;
    return false;
  }

  function getTargetForChapter(chapIdx, i, t) {
    const p = particles[i];
    const isMobile = width < 980;

    if (chapIdx === 0) return dinoTargets[i];

    // 1: 3D Double-Helix Funnel (cleared from mobile right edge & desktop top buttons)
    if (chapIdx === 1) {
      const cx = isMobile ? width * 0.5 : width * 0.72;
      const cy = isMobile ? height * 0.22 : height * 0.53;
      const level = p.v;
      const flow = (level - t * 0.12 + 1) % 1;
      const isCore = i % 5 === 0;
      const radius = (isCore ? 22 : (isMobile ? 108 : 210)) * (1 - level * 0.78) + 10;
      const angle = p.theta + level * Math.PI * 1.4 + t * 0.32;
      const y3d = (level - 0.5) * (isMobile ? 175 : 335);
      const x3d = Math.cos(angle) * radius;
      const z3d = Math.sin(angle) * radius;
      const persp = 520 / (520 + z3d);
      return {
        x: cx + x3d * persp,
        y: cy + y3d * persp,
        accent: (flow < 0.08 && i % 2 === 0) || (flow > 0.78 && i % 3 === 0),
        eye: false,
        dim: z3d < 0,
        size: (isCore ? 2.1 : 1.55 + (1 - level) * 0.65) * persp,
        u: level
      };
    }

    // 2: Full-width rolling 3D Dotted Wave (inspired by React Bits Pro Dotted Waves)
    if (chapIdx === 2) {
      const cols = isMobile ? 30 : 52;
      const rows = Math.ceil(COUNT / cols);
      const r = Math.floor(i / cols);
      const c = i % cols;
      const u = (c / Math.max(1, cols - 1)) * 2 - 1; // -1..1 across width
      const v = (r / Math.max(1, rows - 1)) * 2 - 1; // -1..1 depth
      const waveA = Math.sin(u * 4.2 + t * 1.15 + v * 1.4);
      const waveB = Math.cos(v * 3.1 - t * 0.85 + u * 1.6);
      const waveC = Math.sin(u * 2.1 - v * 2.6 + t * 0.72);
      const elevation = waveA * 0.48 + waveB * 0.34 + waveC * 0.18;
      const x3d = u * (isMobile ? width * 0.48 : Math.min(width * 0.48, 680));
      const z3d = v * (isMobile ? 140 : 210);
      // Keep a broad depth ribbon underneath the rolling crests so phase
      // cancellation between the animated waves cannot flatten the field.
      const y3d = elevation * (isMobile ? 40 : 60) + v * (isMobile ? 52 : 84);
      const persp = 580 / (580 + z3d);
      const isCrest = elevation > 0.56;
      return {
        x: width * 0.5 + x3d * persp,
        y: height * (isMobile ? 0.34 : 0.38) + y3d * persp,
        accent: isCrest,
        eye: false,
        dim: elevation < -0.25,
        size: (isCrest ? 2.55 : 1.4 + (elevation + 1) * 0.35) * persp,
        u: (u + 1) * 0.5
      };
    }

    // 3: 3D Orbital Node-Rings (LEFT half on desktop, cleanly above text on mobile)
    if (chapIdx === 3) {
      const ring = i % 3;
      const isActiveRing = activeRingIdx === ring;
      const cx = isMobile ? width * 0.5 : width * 0.28;
      const cy = isMobile ? height * 0.21 : height * 0.5;
      const r = (isMobile ? 68 : 165) + ring * (isMobile ? 18 : 54);
      const a = p.theta + t * (0.28 + ring * 0.1) * (ring % 2 === 0 ? 1 : -1);
      const tilt = 0.5 + ring * 0.32;
      const x3d = Math.cos(a) * r;
      const z3d = Math.sin(a) * r;
      const y3d = z3d * Math.sin(tilt);
      const persp = 540 / (540 + z3d * Math.cos(tilt));
      const isSat = i % 24 === 0;
      return {
        x: cx + x3d * persp,
        y: cy + y3d * persp,
        accent: isActiveRing ? (i % 2 === 0) : isSat,
        eye: false,
        dim: activeRingIdx >= 0 && !isActiveRing ? true : z3d < -r * 0.2,
        size: (isActiveRing ? 2.45 : isSat ? 3.0 : 1.5 + (z3d > 0 ? 0.5 : 0)) * persp,
        u: p.u
      };
    }

    // 4: Tall 9-Tier Rotating 3D Database Cylinder (cleanly above text on mobile)
    if (chapIdx === 4) {
      const cx = isMobile ? width * 0.5 : width * 0.72;
      const cy = isMobile ? height * 0.21 : height * 0.52;
      const tiers = 9;
      const tier = i % tiers;
      const inActiveLayer = activeDbGroup >= 0 && tierMatchesGroup(tier, activeDbGroup);
      const tierY = ((tier / (tiers - 1)) - 0.5) * (isMobile ? 135 : 320);
      const radius = (isMobile ? 84 : 205) + (inActiveLayer ? 12 : 0);
      const a = p.theta + dbAngle;
      const x3d = Math.cos(a) * radius;
      const z3d = Math.sin(a) * radius;
      const tiltX = 0.38;
      const yRot = tierY * Math.cos(tiltX) - z3d * Math.sin(tiltX);
      const zRot = tierY * Math.sin(tiltX) + z3d * Math.cos(tiltX);
      const persp = 620 / (620 + zRot);
      const isRim = tier === 0 || tier === tiers - 1 || tier === 4;
      return {
        x: cx + x3d * persp,
        y: cy + yRot * persp,
        accent: inActiveLayer ? true : (activeDbGroup < 0 && isRim && i % 4 === 0),
        eye: false,
        dim: activeDbGroup >= 0 ? !inActiveLayer : zRot < 0,
        size: (inActiveLayer ? 2.5 : isRim ? 2.2 : 1.5) * persp,
        u: tier / tiers
      };
    }

    return worldTargets[i];
  }

  // Hero mouth-to-bottom stream pulse, Raw Input tokens, and architectural 3D guides
  function drawStructuralGuides(chapFloat) {
    const isMobile = width < 980;
    ctx.save();

    // Ambient hero specks so the roaring T-Rex feels grounded in a living atmosphere
    const heroStr = Math.max(0, 1 - Math.abs(chapFloat - 0) * 1.35);
    if (heroStr > 0.04) {
      for (let k = 0; k < 28; k++) {
        const seed = k * 13.37;
        const ax = ((Math.sin(seed) * 0.5 + 0.5) * width + time * (6 + (k % 4) * 2)) % width;
        const ay = (Math.cos(seed * 1.7) * 0.5 + 0.5) * (height * 0.72) + Math.sin(time * 0.8 + seed) * 6;
        const isLime = k % 7 === 0;
        ctx.beginPath();
        ctx.arc(ax, ay, isLime ? 2.1 : 1.25, 0, Math.PI * 2);
        ctx.fillStyle = isLime ? palette.accent : palette.fog;
        ctx.globalAlpha = heroStr * (isLime ? 0.45 : 0.28);
        ctx.fill();
      }
    }

    // 2. Calm, larger floating raw log tokens beside Chapter 2's 3D funnel
    const inputStr = Math.max(0, 1 - Math.abs(chapFloat - 1) * 1.4);
    if (inputStr > 0.04) {
      const cx = isMobile ? width * 0.5 : width * 0.72;
      const cy = isMobile ? height * 0.27 : height * 0.5;
      ctx.font = `500 ${isMobile ? 11.5 : 13.5}px "Geist Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      RAW_TOKENS.forEach((tok, idx) => {
        const level = (tok.phase + time * tok.speed) % 1;
        const rad = (isMobile ? 148 : 258) * (1 - level * 0.35);
        const a = tok.angleOffset + time * 0.14;
        const tx = cx + Math.cos(a) * rad;
        const ty = cy + (level - 0.5) * (isMobile ? 180 : 320);
        const fade = Math.sin(level * Math.PI);
        ctx.fillStyle = idx % 2 === 0 ? palette.accent : palette.ink;
        ctx.globalAlpha = inputStr * fade * 0.78;
        ctx.fillText(tok.text, tx, ty);
      });
      ctx.textAlign = "left";
    }

    // (No vertical dashed gates on Chapter 3 — Dotted Waves stands cleanly on its own)

    // 4. Fine elliptical guide rings on Chapter 4 (Orbital Rings — highlights active project ring)
    const orbStr = Math.max(0, 1 - Math.abs(chapFloat - 3) * 1.45);
    if (orbStr > 0.04) {
      const cx = isMobile ? width * 0.5 : width * 0.28;
      const cy = isMobile ? height * 0.21 : height * 0.5;
      ctx.strokeStyle = palette.accent;
      [0, 1, 2].forEach((ring) => {
        const isAct = activeRingIdx === ring;
        const r = (isMobile ? 68 : 165) + ring * (isMobile ? 18 : 54);
        const tilt = 0.5 + ring * 0.32;
        ctx.lineWidth = isAct ? 1.8 : 1;
        ctx.globalAlpha = orbStr * (isAct ? 0.55 : activeRingIdx >= 0 ? 0.08 : 0.15);
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, Math.max(12, r * Math.sin(tilt)), 0, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    // 5. Vertical ribs on Chapter 5 (3D Database Cylinder)
    const dbStr = Math.max(0, 1 - Math.abs(chapFloat - 4) * 1.45);
    if (dbStr > 0.04) {
      const cx = isMobile ? width * 0.5 : width * 0.72;
      const cy = isMobile ? height * 0.21 : height * 0.52;
      const radius = isMobile ? 84 : 205;
      const hHalf = (isMobile ? 135 : 320) * 0.5;
      const tiltX = 0.38;
      ctx.strokeStyle = palette.fog;
      ctx.globalAlpha = dbStr * 0.16;
      ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + dbAngle;
        const x3 = Math.cos(a) * radius;
        const z3 = Math.sin(a) * radius;
        const yt = -hHalf * Math.cos(tiltX) - z3 * Math.sin(tiltX);
        const zt = -hHalf * Math.sin(tiltX) + z3 * Math.cos(tiltX);
        const pt = 620 / (620 + zt);
        const yb = hHalf * Math.cos(tiltX) - z3 * Math.sin(tiltX);
        const zb = hHalf * Math.sin(tiltX) + z3 * Math.cos(tiltX);
        const pb = 620 / (620 + zb);
        ctx.beginPath();
        ctx.moveTo(cx + x3 * pt, cy + yt * pt);
        ctx.lineTo(cx + x3 * pb, cy + yb * pb);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // Signal Map Overlay (arcs, traces, ripples, Naga beacon + route captions event)
  const signals = [];
  const traces = [];
  const ripples = [];
  let spawnTimer = 0;

  function arcPoint(p0, p1, t, arcHeight = 0.28) {
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const lift = Math.min(height * 0.24, dist * arcHeight + 16);
    const cx = (p0.x + p1.x) * 0.5;
    const cy = (p0.y + p1.y) * 0.5 - lift;
    const inv = 1 - t;
    return { x: inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x, y: inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y };
  }

  function sendSignal(fromId, toId) {
    const from = CITIES.find((c) => c.id === fromId);
    const to = CITIES.find((c) => c.id === toId);
    if (!from || !to || from.id === to.id) return;
    signals.push({ from, to, t: 0, duration: 1.4 + Math.random() * 0.6, trail: 0.34, arcHeight: 0.24 + Math.random() * 0.1 });
  }

  function burst(fromId = "naga") {
    const others = CITIES.filter((c) => c.id !== fromId).sort(() => Math.random() - 0.5).slice(0, 4);
    others.forEach((c, idx) => setTimeout(() => sendSignal(fromId, c.id), idx * 130));
  }

  function drawSignalOverlay(strength, dt) {
    if (strength <= 0.04) return;
    const mb = getMapBox();
    if (!paused && !reducedMotion) {
      spawnTimer += dt;
      if (spawnTimer > 1.05) {
        spawnTimer = 0;
        const from = Math.random() < 0.65 ? CITIES[0] : CITIES[Math.floor(Math.random() * CITIES.length)];
        const to = CITIES[Math.floor(Math.random() * CITIES.length)];
        if (from.id !== to.id) sendSignal(from.id, to.id);
      }
    }

    ctx.save();
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      if (!paused && !reducedMotion) r.r += dt * 78;
      r.alpha = Math.max(0, 1 - r.r / r.maxR);
      if (r.alpha <= 0) ripples.splice(i, 1);
    }

    for (let i = traces.length - 1; i >= 0; i--) {
      const tr = traces[i];
      if (!paused && !reducedMotion) tr.alpha -= dt * 0.18;
      if (tr.alpha <= 0) { traces.splice(i, 1); continue; }
      const p0 = projectCity(tr.from.lon, tr.from.lat, mb);
      const p1 = projectCity(tr.to.lon, tr.to.lat, mb);
      ctx.beginPath();
      for (let s = 0; s <= 20; s++) {
        const pt = arcPoint(p0, p1, s / 20, tr.arcHeight);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = strength * tr.alpha * 0.24;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    for (let i = signals.length - 1; i >= 0; i--) {
      const sig = signals[i];
      if (!paused && !reducedMotion) sig.t += dt / sig.duration;
      if (sig.t >= 1) {
        const dest = projectCity(sig.to.lon, sig.to.lat, mb);
        ripples.push({ x: dest.x, y: dest.y, r: 4, maxR: 62, alpha: 1 });
        traces.push({ from: sig.from, to: sig.to, arcHeight: sig.arcHeight, alpha: 1 });
        // Broadcast landed route so app.js can fade in live caption
        window.dispatchEvent(new CustomEvent("pl:route", {
          detail: { label: `${sig.from.short} → ${sig.to.short}` }
        }));
        signals.splice(i, 1);
        continue;
      }
      const p0 = projectCity(sig.from.lon, sig.from.lat, mb);
      const p1 = projectCity(sig.to.lon, sig.to.lat, mb);
      const tailStart = Math.max(0, sig.t - sig.trail);
      for (let s = 0; s < 16; s++) {
        const u0 = tailStart + (sig.t - tailStart) * (s / 16);
        const u1 = tailStart + (sig.t - tailStart) * ((s + 1) / 16);
        const a = arcPoint(p0, p1, u0, sig.arcHeight);
        const b = arcPoint(p0, p1, u1, sig.arcHeight);
        const fade = (s + 1) / 16;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = strength * fade * fade * 0.94;
        ctx.lineWidth = 1 + fade * 1.5;
        ctx.stroke();
      }
      const head = arcPoint(p0, p1, sig.t, sig.arcHeight);
      ctx.beginPath();
      ctx.arc(head.x, head.y, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = strength;
      ctx.fill();
    }

    ctx.font = `500 10.5px "Geist Mono", ui-monospace, monospace`;
    ctx.textBaseline = "middle";
    CITIES.forEach((city, idx) => {
      const pt = projectCity(city.lon, city.lat, mb);
      const isHover = hoveredCity && hoveredCity.id === city.id;
      if (city.anchor || isHover) {
        const pulse = 1 + Math.sin(time * 3 + idx) * 0.35;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (city.anchor ? 11 : 9) * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = strength * (city.anchor ? 0.55 : 0.72);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, city.anchor ? 4.4 : isHover ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fillStyle = (city.anchor || isHover) ? palette.accent : palette.ink;
      ctx.globalAlpha = strength * ((city.anchor || isHover) ? 1 : 0.85);
      ctx.fill();
      if (city.anchor && width > 340) {
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = strength * 0.96;
        if (width < 520) {
          ctx.textAlign = "right";
          ctx.fillText("NAGA CITY, PH", pt.x - 10, pt.y);
          ctx.textAlign = "left";
        } else {
          ctx.fillText("NAGA CITY, PH", pt.x + 12, pt.y);
        }
      }
    });
    ctx.restore();
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStaticTargets();
  }

  const chapters = Array.from(document.querySelectorAll("[data-chapter]"));
  function getChapterFloat() {
    if (!chapters.length) return 0;
    const mid = window.scrollY + height * 0.5;
    for (let i = 0; i < chapters.length - 1; i++) {
      const aMid = chapters[i].offsetTop + chapters[i].offsetHeight * 0.5;
      const bMid = chapters[i + 1].offsetTop + chapters[i + 1].offsetHeight * 0.5;
      if (mid >= aMid && mid <= bMid) return i + (mid - aMid) / Math.max(1, bMid - aMid);
      if (mid < aMid) return i;
    }
    return chapters.length - 1;
  }

  let chapSmooth = 0;
  let lastTs = performance.now();

  function tick(ts) {
    const dt = Math.min(0.035, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!paused && !reducedMotion) {
      time += dt;
      // Gently slow down DB cylinder rotation when inspecting a hovered layer
      dbAngle += dt * (activeDbGroup >= 0 ? 0.05 : 0.22);
      blinkTimer += dt;
      const pEase = 1 - Math.exp(-dt * 9.5);
      smoothPX += (pointerX - smoothPX) * pEase;
      smoothPY += (pointerY - smoothPY) * pEase;
      pointerStrength += ((pointerActive ? 1 : 0) - pointerStrength) * (1 - Math.exp(-dt * 6));
    }

    const chapTarget = getChapterFloat();
    const prevChap = chapSmooth;
    chapSmooth += (chapTarget - chapSmooth) * (reducedMotion ? 1 : 0.1);
    const morphSpeed = Math.abs(chapSmooth - prevChap) * 42;

    const iA = Math.min(5, Math.max(0, Math.floor(chapSmooth)));
    const iB = Math.min(5, iA + 1);
    const frac = chapSmooth - iA;
    const isBlinking = (blinkTimer % 5.2) > 5.04;
    const pulseWaveU = (time * 0.34) % 1.35;
    const mapStrength = Math.max(0, Math.min(1, (chapSmooth - 4.35) / 0.55));
    const baseOpacity = palette.isDark ? 0.96 : 0.86;

    ctx.clearRect(0, 0, width, height);
    drawStructuralGuides(chapSmooth);

    for (let i = 0; i < COUNT; i++) {
      const p = particles[i];
      const a = getTargetForChapter(iA, i, time);
      const b = getTargetForChapter(iB, i, time);

      const stagger = (i % 15) * 0.014;
      const localFrac = Math.max(0, Math.min(1, (frac - stagger) / (1 - 15 * 0.014)));
      const blend = localFrac * localFrac * (3 - 2 * localFrac);

      let tx = a.x + (b.x - a.x) * blend;
      let ty = a.y + (b.y - a.y) * blend;

      if (!reducedMotion && !paused) {
        if (iA === 0 && chapSmooth < 0.65) {
          // Organic weighted breathing: feet stay planted while tail & head sway gently
          const heightWeight = Math.max(0, 1 - ((a.y - height * 0.14) / (height * 0.52)));
          const sway = Math.sin(time * 1.25) * 6.5 * heightWeight;
          const tailBob = Math.sin(time * 1.7 + (a.u || 0) * 5.2) * 3.8 * (1 - (a.u || 0) * 0.45);
          tx += sway + Math.sin(time * p.driftSpeed + p.phase) * 1.8;
          ty += tailBob + Math.cos(time * 0.9 * p.driftSpeed + p.phase) * 1.8;
        }
        if (morphSpeed > 0.08) {
          const swirl = Math.min(22, morphSpeed * 15);
          p.vx += Math.sin(p.y * 0.014 + time * 2.6 + p.phase) * swirl * dt;
          p.vy += Math.cos(p.x * 0.014 + time * 2.6 + p.phase) * swirl * dt;
        }

        // Uniform silky hover physics across EVERY dotted formation
        if (pointerStrength > 0.01) {
          const dx = p.x - smoothPX;
          const dy = p.y - smoothPY;
          const d2 = dx * dx + dy * dy;
          const rad = 155;
          if (d2 < rad * rad && d2 > 0.5) {
            const d = Math.sqrt(d2);
            const tNorm = 1 - d / rad;
            const falloff = tNorm * tNorm * (3 - 2 * tNorm) * pointerStrength;
            tx += (dx / d) * falloff * 54;
            ty += (dy / d) * falloff * 54;
          }
        }

        p.vx = (p.vx + (tx - p.x) * p.stiffness * dt) * p.damping;
        p.vy = (p.vy + (ty - p.y) * p.stiffness * dt) * p.damping;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else {
        p.x = tx;
        p.y = ty;
      }

      let rippleGlow = 0;
      if (mapStrength > 0.25 && ripples.length) {
        for (let j = 0; j < ripples.length; j++) {
          const r = ripples[j];
          const band = Math.abs(Math.hypot(p.x - r.x, p.y - r.y) - r.r);
          if (band < 14) rippleGlow = Math.max(rippleGlow, (1 - band / 14) * r.alpha);
        }
      }

      const isEye = iA === 0 && a.eye && chapSmooth < 0.45;
      const inPulseWave = iA === 0 && chapSmooth < 0.5 && Math.abs((a.u || 0) - pulseWaveU) < 0.05;
      const isAccent = (blend < 0.5 ? a.accent : b.accent) || inPulseWave || rippleGlow > 0.08;
      const isDim = blend < 0.5 ? a.dim : b.dim;
      const size = (a.size + (b.size - a.size) * blend) * (inPulseWave ? 1.38 : rippleGlow > 0.08 ? 1.2 + rippleGlow * 0.5 : 1);

      if (isEye && isBlinking) {
        ctx.fillStyle = palette.ink;
        ctx.globalAlpha = baseOpacity * 0.35;
      } else if (isAccent) {
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = Math.min(1, baseOpacity * (rippleGlow > 0.08 ? 0.5 + rippleGlow * 0.5 : 1));
      } else {
        const alpha = mapStrength > 0.5 ? 0.44 : isDim ? 0.3 : 0.9;
        ctx.fillStyle = (isDim || i % 4 === 0) ? palette.fog : palette.ink;
        ctx.globalAlpha = baseOpacity * alpha;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, isEye ? 2.2 : Math.max(0.62, size * 0.84), 0, Math.PI * 2);
      ctx.fill();
    }

    drawSignalOverlay(mapStrength, dt);
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }

  let lastHoverBurstId = null;
  let lastHoverBurstTime = 0;

  if (mapZone) {
    mapZone.addEventListener("pointermove", (e) => {
      const mb = getMapBox();
      let best = null;
      let bestDist = 30;
      CITIES.forEach((c) => {
        const pt = projectCity(c.lon, c.lat, mb);
        const d = Math.hypot(pt.x - e.clientX, pt.y - e.clientY);
        if (d < bestDist) { bestDist = d; best = { ...c, x: pt.x, y: pt.y }; }
      });
      hoveredCity = best;
      if (best && tooltip) {
        tooltip.hidden = false;
        tooltip.style.left = `${best.x}px`;
        tooltip.style.top = `${best.y}px`;
        tooltip.innerHTML = `<div class="${best.anchor ? "tt-accent" : ""}">${best.name}</div><div style="opacity:0.65">${best.coords}</div>`;
        const now = performance.now();
        if (best.id !== lastHoverBurstId || now - lastHoverBurstTime > 2200) {
          lastHoverBurstId = best.id;
          lastHoverBurstTime = now;
          burst(best.id);
        }
      } else if (tooltip) {
        tooltip.hidden = true;
        lastHoverBurstId = null;
      }
    });
    mapZone.addEventListener("pointerleave", () => {
      hoveredCity = null;
      lastHoverBurstId = null;
      if (tooltip) tooltip.hidden = true;
    });
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerActive = true;
  });
  window.addEventListener("pointerleave", () => { pointerActive = false; });

  window.PIPELINE_CANVAS = {
    refreshTheme: readTheme,
    setPaused(next) { paused = !!next; },
    setActiveRing(idx) { activeRingIdx = typeof idx === "number" ? idx : -1; },
    setActiveDbTier(idx) { activeDbGroup = typeof idx === "number" ? idx : -1; },
    burst
  };

  readTheme();
  resize();
  requestAnimationFrame(tick);
})();
