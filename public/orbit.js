// A projected torus of wire meridians and parallels, drawn at device resolution.
(() => {
  const canvas = document.getElementById('orbit');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const tau = Math.PI * 2;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let phase = 0;
  let rafId = 0;
  let lastFrame = 0;

  function draw(offset = 0) {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * scale);
    const targetH = Math.round(height * scale);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const unit = Math.min(width / 4.75, height / 2.85);
    const cx = width * 0.52;
    const cy = height * 0.52;

    function project(u, v, ring = 1.19, tube = 0.47) {
      const r = ring + tube * Math.cos(v);
      const x = r * Math.cos(u + offset);
      const y = r * Math.sin(u + offset);
      const z = tube * Math.sin(v);
      const yp = y * 0.45 - z * 0.894;
      const depth = 0.894 * y + 0.45 * z;
      return [cx + unit * (x * 0.951 + yp * 0.309), cy + unit * (yp * 0.951 - x * 0.309), depth];
    }

    function line(p, q, color, weight) {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    }

    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 2.25);
    halo.addColorStop(0, 'rgba(41,138,184,.22)');
    halo.addColorStop(1, 'rgba(41,138,184,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    for (const radius of [1.88, 2.04]) {
      ctx.beginPath();
      for (let j = 0; j <= 180; j++) {
        const p = project((tau * j) / 180, 0, radius, 0);
        if (!j) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.strokeStyle = 'rgba(116,174,211,.42)';
      ctx.lineWidth = 0.7;
      ctx.setLineDash(radius > 2 ? [3, 6] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const polygons = [];
    const nu = 84;
    const nv = 28;
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const u = (tau * i) / nu;
        const v = (tau * j) / nv;
        const points = [
          project(u, v),
          project(u + tau / nu, v),
          project(u + tau / nu, v + tau / nv),
          project(u, v + tau / nv),
        ];
        polygons.push({ points, depth: points.reduce((s, p) => s + p[2], 0) / 4, u, v });
      }
    }
    polygons.sort((a, b) => a.depth - b.depth);
    for (const { points, depth, u, v } of polygons) {
      const light = Math.max(0, 0.45 + 0.34 * Math.sin(v) + 0.26 * Math.cos(u + offset + 1));
      ctx.beginPath();
      points.forEach((p, idx) => (idx ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = 'rgb(' + [16 + 18 * light, 48 + 41 * light, 82 + 45 * light].map(Math.round).join(',') + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(142,212,248,' + (0.18 + light * 0.48 + Math.max(0, depth) * 0.09) + ')';
      ctx.lineWidth = 0.66;
      ctx.stroke();
    }

    for (const [a, r] of [[2.7, 1.88], [5.8, 2.04], [0.78, 1.88]]) {
      const [x, y] = project(a + offset * 0.6, 0, r, 0);
      ctx.beginPath();
      ctx.arc(x, y, 3.1, 0, tau);
      ctx.fillStyle = '#9be6da';
      ctx.fill();
    }
    for (const [x, y] of [[0.18, 0.25], [0.83, 0.2], [0.81, 0.8], [0.16, 0.8]]) {
      line([x * width - 3, y * height], [x * width + 3, y * height], '#7297b7', 0.8);
      line([x * width, y * height - 3], [x * width, y * height + 3], '#7297b7', 0.8);
    }
  }

  function tick(now) {
    if (document.hidden || reduceMotion) return;
    if (now - lastFrame >= 65) {
      lastFrame = now;
      phase = (phase + 0.0055) % tau;
      draw(phase);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    draw(phase);
    if (!reduceMotion && !document.hidden && !rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden) {
      start();
    }
  });

  if (window.ResizeObserver) {
    new ResizeObserver(() => draw(phase)).observe(canvas);
  } else {
    window.addEventListener('resize', () => draw(phase));
  }
  start();
})();
