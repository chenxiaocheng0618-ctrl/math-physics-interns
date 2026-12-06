// Zero-dependency WeChat sharing helpers: safe clipboard copy, share copy builder,
// built-in ISO-18004 QR encoder (V1-V8, EC-L), and 2x Retina poster canvas generator.
(function () {
  'use strict';

  // ---- 1. Minimal ISO/IEC 18004 QR Code Generator (Byte Mode, Level L, V1-V8) ----
  const QR_SPEC = [
    null,
    { size: 21, total: 26, blocks: 1, dataPerBlock: 19, ecPerBlock: 7, align: [] },
    { size: 25, total: 44, blocks: 1, dataPerBlock: 34, ecPerBlock: 10, align: [6, 18] },
    { size: 29, total: 70, blocks: 1, dataPerBlock: 55, ecPerBlock: 15, align: [6, 22] },
    { size: 33, total: 100, blocks: 1, dataPerBlock: 80, ecPerBlock: 20, align: [6, 26] },
    { size: 37, total: 134, blocks: 1, dataPerBlock: 108, ecPerBlock: 26, align: [6, 30] },
    { size: 41, total: 172, blocks: 2, dataPerBlock: 68, ecPerBlock: 18, align: [6, 34] },
    { size: 45, total: 196, blocks: 2, dataPerBlock: 78, ecPerBlock: 20, align: [6, 22, 38] },
    { size: 49, total: 242, blocks: 2, dataPerBlock: 97, ecPerBlock: 24, align: [6, 24, 42] },
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_EXP[i + 255] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const buf = new Uint8Array(data.length + ecLen);
    buf.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buf.slice(data.length);
  }

  function utf8Bytes(str) {
    if (window.TextEncoder) return Array.from(new TextEncoder().encode(str));
    const enc = unescape(encodeURIComponent(str));
    return Array.from(enc, (c) => c.charCodeAt(0));
  }

  function encodeQR(text) {
    const bytes = utf8Bytes(String(text || ''));
    let version = 0;
    for (let v = 1; v < QR_SPEC.length; v++) {
      const cap = QR_SPEC[v].blocks * QR_SPEC[v].dataPerBlock;
      if (bytes.length + 2 <= cap) {
        version = v;
        break;
      }
    }
    if (!version) return null;

    const spec = QR_SPEC[version];
    const totalData = spec.blocks * spec.dataPerBlock;
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = totalData * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      codewords.push(val);
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (codewords.length < totalData) {
      codewords.push(pads[pIdx % 2]);
      pIdx++;
    }

    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const start = b * spec.dataPerBlock;
      const slice = codewords.slice(start, start + spec.dataPerBlock);
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
    }

    const finalBytes = [];
    for (let i = 0; i < spec.dataPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
    }

    const n = spec.size;
    const grid = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const fixed = Array.from({ length: n }, () => new Uint8Array(n));

    const setMod = (r, c, dark) => {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        grid[r][c] = dark ? 1 : 0;
        fixed[r][c] = 1;
      }
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr;
          const c = c0 + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark =
            inBox &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r, c, dark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    for (let i = 8; i < n - 8; i++) {
      setMod(6, i, i % 2 === 0);
      setMod(i, 6, i % 2 === 0);
    }

    for (const r0 of spec.align) {
      for (const c0 of spec.align) {
        if ((r0 <= 8 && c0 <= 8) || (r0 <= 8 && c0 >= n - 8) || (r0 >= n - 8 && c0 <= 8)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setMod(r0 + dr, c0 + dc, dark);
          }
        }
      }
    }

    setMod(n - 8, 8, true);

    // Reserve format & version info regions
    for (let i = 0; i <= 8; i++) {
      if (!fixed[8][i]) fixed[8][i] = 1;
      if (!fixed[i][8]) fixed[i][8] = 1;
    }
    for (let i = n - 8; i < n; i++) {
      if (!fixed[8][i]) fixed[8][i] = 1;
      if (!fixed[i][8]) fixed[i][8] = 1;
    }
    if (version >= 7) {
      let rem = version << 12;
      for (let i = 17; i >= 12; i--) if ((rem >> i) & 1) rem ^= 0x1f25 << (i - 12);
      const verBits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (verBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = n - 11 + (i % 3);
        setMod(a, b, bit === 1);
        setMod(b, a, bit === 1);
      }
    }

    // Place data bits in upward/downward zig-zag columns
    const stream = [];
    for (const byte of finalBytes) {
      for (let i = 7; i >= 0; i--) stream.push((byte >> i) & 1);
    }
    let bitIdx = 0;
    let up = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < n; step++) {
        const r = up ? n - 1 - step : step;
        for (const dc of [0, -1]) {
          const c = col + dc;
          if (!fixed[r][c]) {
            grid[r][c] = bitIdx < stream.length ? stream[bitIdx++] : 0;
          }
        }
      }
      up = !up;
    }

    const masks = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
    ];

    function applyFormat(mat, maskId) {
      const data = (0b01 << 3) | maskId;
      let rem = data << 10;
      for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
      const fmt = ((data << 10) | rem) ^ 0x5412;

      for (let i = 0; i < 6; i++) {
        mat[8][i] = (fmt >> (14 - i)) & 1;
        mat[5 - i][8] = (fmt >> (5 - i)) & 1;
      }
      mat[8][7] = (fmt >> 8) & 1;
      mat[8][8] = (fmt >> 7) & 1;
      mat[7][8] = (fmt >> 6) & 1;

      for (let i = 0; i < 7; i++) mat[n - 1 - i][8] = (fmt >> (14 - i)) & 1;
      for (let i = 0; i < 8; i++) mat[8][n - 8 + i] = (fmt >> (7 - i)) & 1;
    }

    function penalty(mat) {
      let score = 0;
      for (let r = 0; r < n; r++) {
        let run = 1;
        for (let c = 1; c < n; c++) {
          if (mat[r][c] === mat[r][c - 1]) run++;
          else {
            if (run >= 5) score += run - 2;
            run = 1;
          }
        }
        if (run >= 5) score += run - 2;
      }
      for (let c = 0; c < n; c++) {
        let run = 1;
        for (let r = 1; r < n; r++) {
          if (mat[r][c] === mat[r - 1][c]) run++;
          else {
            if (run >= 5) score += run - 2;
            run = 1;
          }
        }
        if (run >= 5) score += run - 2;
      }
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const sum = mat[r][c] + mat[r + 1][c] + mat[r][c + 1] + mat[r + 1][c + 1];
          if (sum === 0 || sum === 4) score += 3;
        }
      }
      return score;
    }

    let bestMat = null;
    let bestScore = Infinity;
    for (let m = 0; m < masks.length; m++) {
      const candidate = grid.map((row, r) =>
        row.map((val, c) => (fixed[r][c] ? val : val ^ (masks[m](r, c) ? 1 : 0)))
      );
      applyFormat(candidate, m);
      const score = penalty(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestMat = candidate;
      }
    }
    return bestMat;
  }

  // ---- 2. Clipboard & Share Copy Builders ----
  async function copyText(text) {
    if (window.AndroidBridge && typeof window.AndroidBridge.copyText === 'function') {
      try {
        if (window.AndroidBridge.copyText(String(text))) return true;
      } catch {}
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback for WeChat WebView
      }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function buildShareText(job, stats, url) {
    if (job) {
      const mode = job.workMode === 'remote' ? '全远程' : job.workMode === 'hybrid' ? '混合办公' : '现场办公';
      const salary = job.salary ? ` | 薪资：${job.salary}` : '';
      return [
        `【数理实习观测站】${job.company} · ${job.title}`,
        `📍 ${job.cities.join(' / ')} · ${mode} · ${job.degree}${salary}`,
        `✅ 适配依据：${job.quote}`,
        `🔗 岗位直达链接：${url}`,
      ].join('\n');
    }
    return [
      '【数理实习观测站】2029 届数学 / 物理 / 不限专业名企实习汇总',
      `📊 当前在招 ${stats.active} 个岗位（上海 ${stats.shanghai} 岗 · 远程/混合 ${stats.remoteOrHybrid} 岗 · 覆盖 ${stats.companies} 家企业）`,
      '🕘 每日 09:00 自动巡检更新，附官网专业要求原文、薪资来源与完整中文拆解',
      `🔗 微信直接打开：${url}`,
    ].join('\n');
  }

  // ---- 3. Canvas Poster Renderer ----
  function wrapLines(ctx, text, maxWidth, maxLines = 3) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let current = '';
    for (const ch of chars) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = ch;
        if (lines.length === maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length < maxLines && current) lines.push(current);
    if (lines.length === maxLines && chars.length > lines.join('').length) {
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
    }
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawQR(ctx, matrix, x, y, boxSize) {
    const n = matrix.length;
    const quiet = 2;
    const cell = boxSize / (n + quiet * 2);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x, y, boxSize, boxSize, 10);
    ctx.fill();
    ctx.fillStyle = '#0f233a';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c] === 1) {
          ctx.fillRect(
            Math.floor(x + (c + quiet) * cell),
            Math.floor(y + (r + quiet) * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
  }

  function renderPosterDataUrl(canvas, { job, stats, url, lastRun }) {
    const W = 750;
    const H = 1040;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, W, H);

    // Top Hero Header
    const grad = ctx.createLinearGradient(0, 0, W, 310);
    grad.addColorStop(0, '#0f2744');
    grad.addColorStop(0.6, '#153b63');
    grad.addColorStop(1, '#184e6f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 300);

    // Subtle grid on header
    ctx.strokeStyle = 'rgba(138, 196, 224, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 440; x < W; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 300);
      ctx.stroke();
    }
    for (let y = 34; y < 300; y += 34) {
      ctx.beginPath();
      ctx.moveTo(420, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Header badge
    ctx.fillStyle = '#7be0cf';
    ctx.beginPath();
    ctx.arc(54, 58, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c2e4ee';
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('上海优先 · 2029 届 · 每日 09:00 自动更新', 70, 65);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('数理实习观测站', 48, 134);

    ctx.fillStyle = '#c9ddec';
    ctx.font = '400 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('数学、物理与不限专业名企实习数据库', 48, 178);

    // Sync pill
    roundRect(ctx, 48, 208, 282, 42, 21);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.fill();
    ctx.fillStyle = '#dff3f7';
    ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`最新巡检：${(lastRun || '2026-12-06').replaceAll('-', '.')}`, 68, 236);

    // Main White Card
    roundRect(ctx, 36, 268, W - 72, 540, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#dbe4ee';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (job) {
      // Single-Job Poster
      ctx.fillStyle = '#1b5e58';
      ctx.font = '600 21px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${job.company} · ${job.field} · ${job.type}`, 70, 322);

      ctx.fillStyle = '#0f233a';
      ctx.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif';
      const titleLines = wrapLines(ctx, job.title, W - 144, 2);
      titleLines.forEach((line, i) => ctx.fillText(line, 70, 370 + i * 44));

      const yAfterTitle = 370 + titleLines.length * 44;
      const modeText = job.workMode === 'remote' ? '全远程' : job.workMode === 'hybrid' ? '混合办公' : '现场办公';
      const metaText = `${job.cities.join(' / ')}  ·  ${modeText}  ·  ${job.degree}`;
      ctx.fillStyle = '#475c70';
      ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(metaText, 70, yAfterTitle + 12);

      if (job.salary) {
        roundRect(ctx, 70, yAfterTitle + 32, 320, 36, 8);
        ctx.fillStyle = '#fdf4e3';
        ctx.fill();
        ctx.fillStyle = '#8b5a14';
        ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(`薪资参考：${job.salary}`, 84, yAfterTitle + 57);
      }

      const quoteY = yAfterTitle + (job.salary ? 88 : 44);
      roundRect(ctx, 70, quoteY, W - 140, 114, 12);
      ctx.fillStyle = '#ecf7f4';
      ctx.fill();

      ctx.fillStyle = '#156256';
      ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('官网要求原文', 90, quoteY + 32);

      ctx.fillStyle = '#204d46';
      ctx.font = '500 19px "PingFang SC", "Microsoft YaHei", sans-serif';
      const qLines = wrapLines(ctx, `“${job.quote}”`, W - 180, 2);
      qLines.forEach((l, i) => ctx.fillText(l, 90, quoteY + 64 + i * 28));

      const reqY = quoteY + 144;
      ctx.fillStyle = '#0f233a';
      ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('核心岗位摘要', 70, reqY);

      ctx.fillStyle = '#3f5368';
      ctx.font = '400 19px "PingFang SC", "Microsoft YaHei", sans-serif';
      const sLines = wrapLines(ctx, job.summary, W - 140, 3);
      sLines.forEach((l, i) => ctx.fillText(l, 70, reqY + 36 + i * 30));
    } else {
      // Whole-Site Poster
      ctx.fillStyle = '#0f233a';
      ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('今日岗位观测概览', 70, 326);

      const cards = [
        [String(stats.active), '当前在招岗位', '#12365d'],
        [String(stats.shanghai), '上海可选岗位', '#0f766e'],
        [String(stats.remoteOrHybrid), '全远程 / 混合办公', '#1d5d8c'],
        [String(stats.companies), '覆盖名企与机构', '#7c5115'],
      ];
      cards.forEach(([num, label, color], idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 70 + col * 314;
        const by = 356 + row * 124;
        roundRect(ctx, bx, by, 294, 106, 14);
        ctx.fillStyle = '#f6f9fc';
        ctx.fill();
        ctx.strokeStyle = '#e1e9f2';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = '700 38px Consolas, "PingFang SC", sans-serif';
        ctx.fillText(num, bx + 22, by + 54);
        ctx.fillStyle = '#4e6276';
        ctx.font = '500 19px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(label, bx + 22, by + 86);
      });

      const highlights = [
        '• 覆盖芯片半导体、AI 科学计算、量化研究、硬件供应链等方向',
        '• 每条岗位均附官网要求原文、专业适配依据及官方直投入口',
        '• GitHub Actions 每天 09:00 自动巡检与补充新岗，无需翻墙微信即开',
      ];
      ctx.fillStyle = '#0f233a';
      ctx.font = '700 21px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('观测站亮点', 70, 646);
      ctx.fillStyle = '#43586c';
      ctx.font = '400 19px "PingFang SC", "Microsoft YaHei", sans-serif';
      highlights.forEach((line, i) => {
        const wrapped = wrapLines(ctx, line, W - 140, 2);
        wrapped.forEach((wl, j) => ctx.fillText(wl, 70, 684 + i * 44 + j * 24));
      });
    }

    // Bottom QR Footer
    roundRect(ctx, 36, 828, W - 72, 176, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#dbe4ee';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const qrMatrix = /^https?:\/\//i.test(url) ? encodeQR(url) : null;
    if (qrMatrix) {
      drawQR(ctx, qrMatrix, 60, 846, 140);
      ctx.fillStyle = '#0f233a';
      ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('微信扫码 · 直达最新岗位', 222, 892);
      ctx.fillStyle = '#4c6175';
      ctx.font = '400 19px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('长按图片即可保存或转发给同门同学', 222, 928);
      ctx.fillStyle = '#1b6c61';
      ctx.font = '500 17px Consolas, "PingFang SC", sans-serif';
      const urlLines = wrapLines(ctx, url, 450, 2);
      urlLines.forEach((l, i) => ctx.fillText(l, 222, 962 + i * 22));
    } else {
      ctx.fillStyle = '#0f233a';
      ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('数理实习观测站 · 分享卡片', 70, 886);
      ctx.fillStyle = '#4c6175';
      ctx.font = '400 19px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('长按保存海报，部署上线后将自动嵌入微信直达二维码', 70, 926);
      ctx.fillStyle = '#1b6c61';
      ctx.font = '500 17px Consolas, "PingFang SC", sans-serif';
      const urlLines = wrapLines(ctx, url, W - 140, 2);
      urlLines.forEach((l, i) => ctx.fillText(l, 70, 964 + i * 22));
    }

    return canvas.toDataURL('image/png');
  }

  window.ShareCard = { copyText, buildShareText, renderPosterDataUrl, encodeQR };
})();
