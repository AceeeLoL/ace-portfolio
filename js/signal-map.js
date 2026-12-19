(() => {
  const canvas = document.getElementById("signal-map-canvas");
  const frame = document.getElementById("signal-map-frame");
  const tooltip = document.getElementById("map-tooltip");
  if (!canvas || !frame) return;

  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 800;
  let height = 390;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let paused = false;
  let hoveredCity = null;

  const palette = {
    dot: "rgba(232,234,230,0.18)",
    ink: "#e8eae6",
    fog: "#949c91",
    accent: "#7ce362",
    isDark: true
  };

  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    palette.dot = cs.getPropertyValue("--map-dot").trim() || "rgba(232,234,230,0.18)";
    palette.ink = cs.getPropertyValue("--ink").trim() || "#e8eae6";
    palette.fog = cs.getPropertyValue("--fog").trim() || "#949c91";
    palette.accent = cs.getPropertyValue("--accent").trim() || "#7ce362";
    palette.isDark = document.documentElement.classList.contains("dark");
  }

  // Simplified continental silhouettes in [lon, lat] degrees
  const LAND_POLYS = [
    // North America
    [[-168, 66], [-140, 70], [-125, 68], [-110, 70], [-95, 68], [-82, 62], [-66, 56], [-56, 50], [-65, 44], [-75, 36], [-80, 26], [-85, 29], [-92, 26], [-97, 22], [-90, 20], [-84, 14], [-80, 9], [-88, 13], [-104, 19], [-112, 28], [-120, 34], [-124, 44], [-132, 54], [-148, 60], [-164, 58]],
    // Greenland
    [[-52, 62], [-42, 60], [-24, 68], [-22, 78], [-38, 82], [-56, 78], [-60, 70]],
    // South America
    [[-79, 9], [-66, 10], [-52, 4], [-36, -6], [-38, -16], [-44, -24], [-54, -34], [-64, -44], [-68, -55], [-74, -48], [-72, -32], [-72, -18], [-81, -6], [-78, 2]],
    // Europe
    [[-10, 36], [-9, 43], [-2, 48], [6, 52], [10, 56], [4, 61], [12, 68], [26, 70], [42, 66], [44, 54], [38, 46], [28, 42], [22, 38], [16, 40], [10, 44], [2, 42]],
    // UK & Ireland
    [[-9, 52], [-6, 58], [1, 56], [2, 51], [-5, 50]],
    // Africa
    [[-16, 14], [-12, 28], [-4, 35], [10, 36], [24, 32], [34, 30], [40, 16], [50, 12], [44, -4], [36, -18], [28, -32], [18, -34], [14, -22], [12, -8], [4, 4], [-8, 5], [-16, 10]],
    // Asia
    [[26, 42], [42, 44], [48, 54], [44, 66], [68, 70], [98, 72], [134, 70], [166, 66], [170, 58], [150, 54], [142, 44], [130, 38], [122, 32], [120, 22], [108, 18], [104, 10], [96, 16], [88, 22], [78, 8], [72, 20], [62, 24], [54, 18], [42, 14], [36, 28], [34, 36]],
    // Japan
    [[130, 32], [134, 35], [141, 41], [145, 44], [142, 37], [137, 33]],
    // Philippines
    [[120, 18], [123, 14], [126, 8], [123, 7], [120, 13]],
    // Australia
    [[114, -22], [122, -16], [136, -12], [146, -18], [152, -26], [150, -36], [140, -38], [128, -34], [116, -34], [114, -26]]
  ];

  // Global relay cities (anchored at Naga City, PH)
  const CITIES = [
    { id: "naga", name: "Naga City, PH", coords: "13.62° N, 123.19° E", lon: 123.19, lat: 13.62, anchor: true },
    { id: "tokyo", name: "Tokyo, JP", coords: "35.68° N, 139.69° E", lon: 139.69, lat: 35.68 },
    { id: "sg", name: "Singapore, SG", coords: "1.35° N, 103.82° E", lon: 103.82, lat: 1.35 },
    { id: "syd", name: "Sydney, AU", coords: "33.87° S, 151.21° E", lon: 151.21, lat: -33.87 },
    { id: "mum", name: "Mumbai, IN", coords: "19.08° N, 72.88° E", lon: 72.88, lat: 19.08 },
    { id: "fra", name: "Frankfurt, DE", coords: "50.11° N, 8.68° E", lon: 8.68, lat: 50.11 },
    { id: "lon", name: "London, UK", coords: "51.51° N, 0.13° W", lon: -0.13, lat: 51.51 },
    { id: "sfo", name: "San Francisco, US", coords: "37.77° N, 122.42° W", lon: -122.42, lat: 37.77 },
    { id: "nyc", name: "New York, US", coords: "40.71° N, 74.01° W", lon: -74.01, lat: 40.71 },
    { id: "sao", name: "São Paulo, BR", coords: "23.55° S, 46.63° W", lon: -46.63, lat: -23.55 }
  ];

  // Miller-like vertical projection clipped to lat [-58..78]
  function project(lon, lat) {
    const padX = width * 0.04;
    const padY = height * 0.08;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const x = padX + ((lon + 175) / 355) * usableW;
    const yNorm = (78 - lat) / (78 + 58);
    const y = padY + yNorm * usableH;
    return { x, y };
  }

  function pointInPoly(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > lat) !== (yj > lat)) &&
        (lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  let mapDots = [];
  function buildMapDots() {
    mapDots = [];
    const step = width < 600 ? 11 : 12;
    for (let y = 10; y < height - 10; y += step) {
      for (let x = 10; x < width - 10; x += step) {
        const padX = width * 0.04;
        const padY = height * 0.08;
        const lon = ((x - padX) / (width - padX * 2)) * 355 - 175;
        const lat = 78 - ((y - padY) / (height - padY * 2)) * (78 + 58);
        if (lat < -58 || lat > 82) continue;
        for (let k = 0; k < LAND_POLYS.length; k++) {
          if (pointInPoly(lon, lat, LAND_POLYS[k])) {
            mapDots.push({ x, y, glow: 0 });
            break;
          }
        }
      }
    }
  }

  // Active signals (arcs with glowing tapered trails), fading traces & dot ripples
  const signals = [];
  const traces = [];
  const ripples = [];

  function arcPoint(p0, p1, t, arcHeight = 0.28) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dist = Math.hypot(dx, dy);
    const lift = Math.min(height * 0.42, dist * arcHeight + 18);
    const cx = (p0.x + p1.x) * 0.5;
    const cy = (p0.y + p1.y) * 0.5 - lift;
    const inv = 1 - t;
    return {
      x: inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x,
      y: inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y
    };
  }

  function send(fromId, toId) {
    const from = CITIES.find((c) => c.id === fromId);
    const to = CITIES.find((c) => c.id === toId);
    if (!from || !to || from.id === to.id) return;
    signals.push({
      from,
      to,
      t: 0,
      duration: 1.45 + Math.random() * 0.65,
      trail: 0.34,
      arcHeight: 0.24 + Math.random() * 0.1
    });
  }

  function burst(fromId = "naga") {
    const targets = CITIES.filter((c) => c.id !== fromId)
      .sort(() => Math.random() - 0.5)
      .slice(0, 4);
    targets.forEach((t, idx) => {
      setTimeout(() => send(fromId, t.id), idx * 140);
    });
  }

  // Periodic autoplay launching signals from Naga & relays
  let spawnTimer = 0;
  function spawnAuto() {
    const fromNaga = Math.random() < 0.65;
    if (fromNaga) {
      const others = CITIES.filter((c) => c.id !== "naga");
      const to = others[Math.floor(Math.random() * others.length)];
      send("naga", to.id);
    } else {
      const a = CITIES[Math.floor(Math.random() * CITIES.length)];
      const b = CITIES[Math.floor(Math.random() * CITIES.length)];
      if (a.id !== b.id) send(a.id, b.id);
    }
  }

  function resize() {
    const rect = frame.getBoundingClientRect();
    width = Math.max(300, Math.floor(rect.width));
    height = Math.max(240, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildMapDots();
  }

  let time = 0;
  let lastTs = performance.now();

  function draw(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!paused && !reducedMotion) {
      time += dt;
      spawnTimer += dt;
      if (spawnTimer > 1.05) {
        spawnTimer = 0;
        spawnAuto();
      }
    }

    ctx.clearRect(0, 0, width, height);

    // 1. Update ripples & dot illumination
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      if (!paused && !reducedMotion) r.r += dt * 78;
      r.alpha = Math.max(0, 1 - r.r / r.maxR);
      if (r.alpha <= 0) ripples.splice(i, 1);
    }

    // 2. Render crisp dotted world map (lighting up dots caught in ripples!)
    for (let i = 0; i < mapDots.length; i++) {
      const d = mapDots[i];
      let glow = 0;
      for (let j = 0; j < ripples.length; j++) {
        const r = ripples[j];
        const dist = Math.hypot(d.x - r.x, d.y - r.y);
        const band = Math.abs(dist - r.r);
        if (band < 12) {
          glow = Math.max(glow, (1 - band / 12) * r.alpha);
        }
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, glow > 0.05 ? 2.1 + glow * 1.1 : 1.55, 0, Math.PI * 2);
      if (glow > 0.05) {
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = 0.25 + glow * 0.75;
      } else {
        ctx.fillStyle = palette.dot;
        ctx.globalAlpha = 1;
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Fading completed route traces
    for (let i = traces.length - 1; i >= 0; i--) {
      const tr = traces[i];
      if (!paused && !reducedMotion) tr.alpha -= dt * 0.16;
      if (tr.alpha <= 0) {
        traces.splice(i, 1);
        continue;
      }
      const p0 = project(tr.from.lon, tr.from.lat);
      const p1 = project(tr.to.lon, tr.to.lat);
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const pt = arcPoint(p0, p1, s / 24, tr.arcHeight);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = tr.alpha * 0.22;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4. Active curved signal arcs & glowing light trails
    for (let i = signals.length - 1; i >= 0; i--) {
      const sig = signals[i];
      if (!paused && !reducedMotion) sig.t += dt / sig.duration;
      if (sig.t >= 1) {
        const dest = project(sig.to.lon, sig.to.lat);
        ripples.push({ x: dest.x, y: dest.y, r: 4, maxR: 62, alpha: 1 });
        traces.push({ from: sig.from, to: sig.to, arcHeight: sig.arcHeight, alpha: 1 });
        signals.splice(i, 1);
        continue;
      }

      const p0 = project(sig.from.lon, sig.from.lat);
      const p1 = project(sig.to.lon, sig.to.lat);
      const tailStart = Math.max(0, sig.t - sig.trail);
      const segments = 18;

      for (let s = 0; s < segments; s++) {
        const u0 = tailStart + (sig.t - tailStart) * (s / segments);
        const u1 = tailStart + (sig.t - tailStart) * ((s + 1) / segments);
        const a = arcPoint(p0, p1, u0, sig.arcHeight);
        const b = arcPoint(p0, p1, u1, sig.arcHeight);
        const fade = (s + 1) / segments;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = fade * fade * 0.92;
        ctx.lineWidth = 1 + fade * 1.4;
        ctx.stroke();
      }

      // Bright head dot
      const head = arcPoint(p0, p1, sig.t, sig.arcHeight);
      ctx.beginPath();
      ctx.arc(head.x, head.y, 3.0, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 1;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 5. Render city relay nodes & pulsing Naga City beacon
    ctx.font = `500 10.5px "Geist Mono", ui-monospace, monospace`;
    ctx.textBaseline = "middle";
    CITIES.forEach((city, idx) => {
      const p = project(city.lon, city.lat);
      const isHover = hoveredCity && hoveredCity.id === city.id;

      if (city.anchor || isHover) {
        const pulse = 1 + Math.sin(time * 3 + idx) * 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (city.anchor ? 10 : 8) * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = city.anchor ? 0.45 : 0.65;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, city.anchor ? 4.4 : isHover ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fillStyle = (city.anchor || isHover) ? palette.accent : palette.ink;
      ctx.globalAlpha = (city.anchor || isHover) ? 1 : 0.78;
      ctx.fill();

      if (city.anchor && width > 460) {
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = 0.95;
        ctx.fillText("NAGA CITY, PH", p.x + 12, p.y);
      }
    });
    ctx.globalAlpha = 1;

    requestAnimationFrame(draw);
  }

  function findNearestCity(mx, my) {
    let best = null;
    let bestDist = 26;
    CITIES.forEach((c) => {
      const p = project(c.lon, c.lat);
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < bestDist) {
        bestDist = d;
        best = { ...c, x: p.x, y: p.y };
      }
    });
    return best;
  }

  frame.addEventListener("pointermove", (e) => {
    const rect = frame.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = findNearestCity(mx, my);
    hoveredCity = hit;
    if (hit && tooltip) {
      tooltip.hidden = false;
      tooltip.style.left = `${hit.x}px`;
      tooltip.style.top = `${hit.y}px`;
      tooltip.innerHTML = `<div class="${hit.anchor ? "tt-accent" : ""}">${hit.name}</div><div style="opacity:0.65">${hit.coords} · click to burst</div>`;
    } else if (tooltip) {
      tooltip.hidden = true;
    }
  });

  frame.addEventListener("pointerleave", () => {
    hoveredCity = null;
    if (tooltip) tooltip.hidden = true;
  });

  frame.addEventListener("click", (e) => {
    const rect = frame.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = findNearestCity(mx, my);
    if (hit) burst(hit.id);
    else burst("naga");
  });

  window.addEventListener("resize", resize);

  window.SIGNAL_MAP = {
    refreshTheme: readTheme,
    setPaused(next) { paused = !!next; },
    burst,
    send
  };

  readTheme();
  resize();
  // Kick off with an opening burst from Naga City
  setTimeout(() => burst("naga"), 350);
  requestAnimationFrame(draw);
})();
