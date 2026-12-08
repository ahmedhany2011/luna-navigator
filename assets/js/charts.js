/* ============================================================
   LUNA NAVIGATOR — charts
   Hand-rolled SVG. No libraries, no CDN.
   Every renderer measures its host and draws at 1:1 px so text
   stays legible on a 360px phone.
   ============================================================ */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reg = new Map();

  function svgEl(tag, attrs) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    return n;
  }
  function clear(host) { while (host.firstChild) host.removeChild(host.firstChild); }

  /* re-render every chart on resize, debounced */
  let rt = null;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { reg.forEach(fn => fn()); }, 140);
  });

  function mount(host, draw) {
    const key = host.id || (host.id = 'ch-' + Math.random().toString(36).slice(2, 9));
    const run = () => {
      const W = Math.max(220, Math.floor(host.clientWidth || 320));
      clear(host);
      const svg = draw(W);
      if (svg) host.appendChild(svg);
    };
    reg.set(key, run);
    run();
    return run;
  }

  const fmt = (v, d) => (v === null || v === undefined || Number.isNaN(v)) ? '—' : Number(v).toFixed(d);

  /* ------------------------------------------------ line chart */
  /* opts: {series:[{pts:[[x,y]...],color,dash,width,area}], yDomain:[a,b], xTicks:[{v,l}],
            yTicks:[n|[..]], band:{lo:[..],hi:[..],xs:[..]}, height, unit, hover} */
  function line(host, opts) {
    const H = opts.height || 230;
    const padL = opts.padL ?? 40, padR = opts.padR ?? 12, padT = 14, padB = 30;
    const ys = opts.yDomain || [-10, 10];
    const xt = opts.xTicks || [];
    const xd = opts.xDomain || [0, 1];

    mount(host, (W) => {
      const iw = W - padL - padR, ih = H - padT - padB;
      const X = v => padL + iw * (v - xd[0]) / (xd[1] - xd[0] || 1);
      const Y = v => padT + ih * (ys[1] - Math.min(ys[1], Math.max(ys[0], v))) / (ys[1] - ys[0] || 1);
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' });

      /* horizontal grid + y labels */
      (opts.yTicks || []).forEach(t => {
        const y = Y(t.v);
        svg.appendChild(svgEl('line', { x1: padL, x2: W - padR, y1: y, y2: y, class: t.v === 0 ? 'zero-line' : 'grid-line' }));
        svg.appendChild(text(padL - 6, y + 3, t.l, 'end'));
      });

      /* horizon / uncertainty band */
      if (opts.band) {
        const { lo, hi, xs } = opts.band;
        let d = '';
        for (let i = 0; i < xs.length; i++) d += (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(hi[i]).toFixed(1);
        for (let i = xs.length - 1; i >= 0; i--) d += 'L' + X(xs[i]).toFixed(1) + ' ' + Y(lo[i]).toFixed(1);
        svg.appendChild(svgEl('path', { d: d + 'Z', class: 'band' }));
        let m = '';
        xs.forEach((x, i) => { m += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(lo[i] + (hi[i] - lo[i]) / 2).toFixed(1); });
        svg.appendChild(svgEl('path', { d: m, class: 'band-line', 'stroke-dasharray': '4 3' }));
      }

      /* series */
      opts.series.forEach(s => {
        if (!s.pts || !s.pts.length) return;
        let d = '';
        s.pts.forEach((p, i) => { d += (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); });
        if (s.area) {
          const d2 = d + `L${X(s.pts[s.pts.length - 1][0]).toFixed(1)} ${Y(ys[0]).toFixed(1)}L${X(s.pts[0][0]).toFixed(1)} ${Y(ys[0]).toFixed(1)}Z`;
          svg.appendChild(svgEl('path', { d: d2, fill: s.color, opacity: s.areaOpacity ?? .10, stroke: 'none' }));
        }
        svg.appendChild(svgEl('path', {
          d, class: 'ser' + (s.dash ? ' ser-thin' : ''),
          stroke: s.color, 'stroke-width': s.width || 1.8,
        }));
      });

      /* x axis */
      svg.appendChild(svgEl('line', { x1: padL, x2: W - padR, y1: padT + ih, y2: padT + ih, class: 'axis-line' }));
      xt.forEach(t => {
        svg.appendChild(text(X(t.v), H - 10, t.l, 'middle'));
      });

      if (opts.yTitle) svg.appendChild(text(4, padT + 8, opts.yTitle, 'start'));

      /* hover crosshair */
      if (opts.hover) {
        const cur = svgEl('line', { y1: padT, y2: padT + ih, stroke: 'rgba(111,227,240,.55)', 'stroke-width': 1, opacity: 0 });
        svg.appendChild(cur);
        const dots = opts.series.map(s => {
          const c = svgEl('circle', { r: 3, fill: s.color, stroke: '#0b1119', 'stroke-width': 1.5, opacity: 0 });
          svg.appendChild(c); return c;
        });
        const hit = svgEl('rect', { x: padL, y: padT, width: iw, height: ih, fill: 'transparent', style: 'cursor:crosshair' });
        svg.appendChild(hit);
        const n = opts.series[0]?.pts?.length || 0;
        const move = ev => {
          const r = svg.getBoundingClientRect();
          const px = (ev.clientX - r.left) * (W / r.width);
          let idx = Math.round((px - padL) / iw * (n - 1));
          idx = Math.max(0, Math.min(n - 1, idx));
          const xv = opts.series[0].pts[idx][0];
          cur.setAttribute('x1', X(xv)); cur.setAttribute('x2', X(xv)); cur.setAttribute('opacity', 1);
          opts.series.forEach((s, k) => {
            if (!s.pts || !s.pts[idx]) { dots[k].setAttribute('opacity', 0); return; }
            dots[k].setAttribute('cx', X(s.pts[idx][0]));
            dots[k].setAttribute('cy', Y(s.pts[idx][1]));
            dots[k].setAttribute('opacity', 1);
          });
          if (opts.hover) opts.hover(idx, xv);
        };
        hit.addEventListener('pointermove', move);
        hit.addEventListener('pointerdown', move);
        hit.addEventListener('pointerleave', () => {
          cur.setAttribute('opacity', 0); dots.forEach(d => d.setAttribute('opacity', 0));
          if (opts.hover) opts.hover(null);
        });
      }
      return svg;
    });
  }

  function text(x, y, s, anchor) {
    const t = svgEl('text', { x, y, 'text-anchor': anchor || 'start' });
    t.textContent = s;
    return t;
  }

  /* ------------------------------------------------ polar calendar
     angle = position through the year (Jan 1 top, clockwise)
     radius = value 0..1  */
  function polar(host, opts) {
    const H = opts.height || 330;
    mount(host, (W) => {
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 42;
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' });
      const ang = t => -Math.PI / 2 + t * 2 * Math.PI;
      const pt = (t, v) => [cx + Math.cos(ang(t)) * R * v, cy + Math.sin(ang(t)) * R * v];

      [0.25, 0.5, 0.75, 1].forEach(v => {
        svg.appendChild(svgEl('circle', { cx, cy, r: R * v, fill: 'none', stroke: 'rgba(146,178,210,.09)', 'stroke-width': 1 }));
      });
      (opts.rings || []).forEach(r => {
        const p = pt(0, r.v);
        svg.appendChild(text(p[0] + 3, p[1] + 2, r.l, 'start'));
      });
      (opts.spokes || []).forEach(s => {
        const a = pt(s.t, 1), b = pt(s.t, .94);
        svg.appendChild(svgEl('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'rgba(146,178,210,.28)' }));
        const c = pt(s.t, 1.11);
        const tt = text(c[0], c[1] + 3, s.l, 'middle');
        tt.setAttribute('style', 'font-family:var(--sans);font-size:9px;fill:#7d8ea2;direction:ltr');
        svg.appendChild(tt);
      });
      opts.series.forEach(s => {
        let d = '';
        s.pts.forEach((p, i) => { const q = pt(p[0], p[1]); d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); });
        if (s.closed !== false) d += 'Z';
        if (s.fill) svg.appendChild(svgEl('path', { d, fill: s.color, opacity: .10, stroke: 'none' }));
        svg.appendChild(svgEl('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 1.7, 'stroke-linejoin': 'round' }));
        if (s.dots) s.pts.forEach(p => {
          const q = pt(p[0], p[1]);
          svg.appendChild(svgEl('circle', { cx: q[0], cy: q[1], r: 1.6, fill: s.color }));
        });
      });
      svg.appendChild(svgEl('circle', { cx, cy, r: 2, fill: 'rgba(146,178,210,.4)' }));
      return svg;
    });
  }

  /* ------------------------------------------------ south-pole map
     real stereographic positions, r = 2R tan((90-|lat|)/2) */
  function poleMap(host, opts) {
    const H = opts.height || 330;
    mount(host, (W) => {
      const cx = W / 2, cy = H / 2 + 2, R = Math.min(W, H) / 2 - 30;
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' });
      const rMax = opts.maxKm || 160;
      /* sqrt radial scale: the inner sites sit 16 and 36 km from the pole and a
         linear scale would pile them on top of each other */
      const rr = km => R * Math.sqrt(Math.min(1, km / rMax));
      const rings = (opts.rings && opts.rings.length) ? opts.rings : [25, 50, 100, 150];
      rings.forEach((k, i) => {
        svg.appendChild(svgEl('circle', { cx, cy, r: rr(k), fill: 'none', stroke: 'rgba(146,178,210,.16)', 'stroke-width': 1, 'stroke-dasharray': i === rings.length - 1 ? '0' : '3 4' }));
      });
      /* meridian reference: 0° east runs up */
      svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: cx, y2: cy - R, stroke: 'rgba(146,178,210,.16)', 'stroke-dasharray': '2 5' }));
      const ref = text(cx, cy - R - 4, 'خط 0° شرقًا', 'middle');
      ref.setAttribute('style', 'font-size:7.5px;fill:#4e5d70;direction:ltr');
      svg.appendChild(ref);
      svg.appendChild(svgEl('circle', { cx, cy, r: 3.2, fill: '#dfeaf5', stroke: '#0b1119', 'stroke-width': 1.5 }));
      const pt = text(cx + 6, cy + 12, 'القطب الجنوبي', 'start');
      pt.setAttribute('style', 'font-size:8px;fill:#9fb4c8;direction:ltr');
      svg.appendChild(pt);

      (opts.points || []).forEach(p => {
        const r = 2 * 1737.4 * Math.tan((90 - Math.abs(p.lat)) * Math.PI / 360);
        const a = p.lon * Math.PI / 180;
        const x = cx + rr(r) * Math.sin(a), y = cy - rr(r) * Math.cos(a);
        /* push the label outward along the radius so inner points never collide */
        let ux = (x - cx), uy = (y - cy);
        const ul = Math.hypot(ux, uy) || 1;
        ux /= ul; uy /= ul;
        const lx = x + ux * 20, ly = y + uy * 20;
        const anchor = ux > 0.25 ? 'start' : ux < -0.25 ? 'end' : 'middle';
        svg.appendChild(svgEl('line', { x1: x, y1: y, x2: lx, y2: ly, stroke: p.color, 'stroke-width': 1, opacity: .45 }));
        svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 10, fill: p.color, opacity: .16 }));
        svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 3.6, fill: p.color, stroke: '#0b1119', 'stroke-width': 1.5 }));
        const lbl = text(lx, ly - 1, p.label, anchor);
        lbl.setAttribute('style', 'font-family:var(--sans);font-size:9px;fill:#dbe7f3;direction:ltr');
        svg.appendChild(lbl);
        const sub = text(lx, ly + 9, Math.round(r) + ' كم من القطب', anchor);
        sub.setAttribute('style', 'font-size:7.5px;fill:#6b7c90;direction:ltr');
        svg.appendChild(sub);
      });
      return svg;
    });
  }

  /* ------------------------------------------------ histogram */
  function histogram(host, opts) {
    const H = opts.height || 150;
    const padL = 6, padR = 6, padT = 8, padB = 22;
    mount(host, (W) => {
      const iw = W - padL - padR, ih = H - padT - padB;
      const max = Math.max(...opts.values) || 1;
      const bw = iw / opts.values.length;
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' });
      opts.values.forEach((v, i) => {
        const h = Math.max(1, ih * v / max);
        svg.appendChild(svgEl('rect', {
          x: padL + i * bw + 1, y: padT + ih - h, width: Math.max(1, bw - 2), height: h,
          rx: 1.5, fill: opts.colorFor ? opts.colorFor(i) : 'rgba(111,227,240,.5)',
        }));
      });
      (opts.xLabels || []).forEach(l => {
        svg.appendChild(text(padL + iw * l.v, H - 7, l.l, 'middle'));
      });
      svg.appendChild(svgEl('line', { x1: padL, x2: W - padR, y1: padT + ih, y2: padT + ih, class: 'axis-line' }));
      return svg;
    });
  }

  /* ------------------------------------------------ weight-space triangle */
  function triangle(host, opts) {
    const H = opts.height || 300;
    mount(host, (W) => {
      const pad = 30;
      const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' });
      const side = Math.min(W - pad * 2, (H - pad * 2) * 1.05);
      const cx = W / 2, topY = (H - side * .86) / 2;
      const V = {
        t: [cx, topY], i: [cx - side / 2, topY + side * .86], c: [cx + side / 2, topY + side * .86],
      };
      const bary = w => [w[0] * V.t[0] + w[1] * V.i[0] + w[2] * V.c[0], w[0] * V.t[1] + w[1] * V.i[1] + w[2] * V.c[1]];
      svg.appendChild(svgEl('polygon', {
        points: `${V.t} ${V.i} ${V.c}`, fill: 'rgba(146,178,210,.03)', stroke: 'rgba(146,178,210,.22)',
      }));
      opts.points.forEach(p => {
        const q = bary(p.w);
        svg.appendChild(svgEl('circle', { cx: q[0], cy: q[1], r: opts.r || 3.4, fill: p.color, opacity: .62 }));
      });
      if (opts.cursor) {
        const q = bary(opts.cursor);
        svg.appendChild(svgEl('circle', { cx: q[0], cy: q[1], r: 8, fill: 'none', stroke: '#eafcfe', 'stroke-width': 1.5 }));
        svg.appendChild(svgEl('circle', { cx: q[0], cy: q[1], r: 3, fill: '#eafcfe' }));
      }
      [[V.t, 'التضاريس'], [V.i, 'الإضاءة'], [V.c, 'الاتصال']].forEach(([v, l], k) => {
        const off = [[0, -9], [-4, 13], [-4, 13]][k];
        const t = text(v[0] + off[0], v[1] + off[1], l, 'middle');
        t.setAttribute('style', 'font-family:var(--sans);font-size:9.5px;fill:#9fb4c8;direction:ltr');
        svg.appendChild(t);
      });
      return svg;
    });
  }

  window.LUNA = window.LUNA || {};
  window.LUNA.chart = { line, polar, poleMap, histogram, triangle };
})();
