// Hand-built SVG charts. Each function returns an SVG string.

const INK = '#1c1917';
const MUTED = '#57534e';
const GRID = '#e7e5e4';
const AXIS = '#d6d3d1';
const TEAL = '#0f766e';

// Plot margins: room on the left for y ticks, at the bottom for x ticks and label.
const M = { l: 60, r: 14, t: 14, b: 52 };

export function formatPct(v: number): string {
  if (!Number.isFinite(v)) return '–';
  if (v > 0 && v < 0.001) return '<0.1%';
  if (v < 1 && v > 0.999) return '>99.9%';
  return `${(v * 100).toFixed(1)}%`;
}

function tickPct(v: number): string {
  const pct = v * 100;
  const digits = pct === 0 || pct >= 10 ? 0 : pct >= 1 ? 1 : 2;
  return `${pct.toFixed(digits)}%`;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Shared frame: title, horizontal grid with y tick labels, axis labels.
function frame(W: number, H: number, title: string, xLabel: string, yLabel: string, yTicks: [number, string][], yMax: number): string {
  const ph = H - M.t - M.b;
  const grid = yTicks
    .map(([v, label]) => {
      const y = M.t + ph - (v / yMax) * ph;
      return `<line x1="${M.l}" x2="${W - M.r}" y1="${y}" y2="${y}" stroke="${v === 0 ? AXIS : GRID}" />` +
        `<text x="${M.l - 8}" y="${y + 4}" text-anchor="end">${label}</text>`;
    })
    .join('');
  return (
    `<title>${esc(title)}</title>` +
    grid +
    `<text x="${M.l + (W - M.l - M.r) / 2}" y="${H - 8}" text-anchor="middle" fill="${INK}">${esc(xLabel)}</text>` +
    `<text transform="translate(14 ${M.t + ph / 2}) rotate(-90)" text-anchor="middle" fill="${INK}">${esc(yLabel)}</text>`
  );
}

function open(W: number, H: number, title: string): string {
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(title)}" font-size="12" fill="${MUTED}" xmlns="http://www.w3.org/2000/svg">`;
}

export interface BarChartOptions {
  values: number[];
  labels: string[];
  colors: string[];
  xLabel: string;
  yLabel: string;
  title: string;
  width?: number;
  height?: number;
}

export function barChart(o: BarChartOptions): string {
  const W = o.width ?? 640;
  const H = o.height ?? 260;
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const max = Math.max(0, ...o.values) || 1;
  const n = Math.max(1, o.values.length);
  const slot = pw / n;
  const gap = slot > 6 ? 2 : slot > 3 ? 1 : 0;
  // Keep bars from turning into slabs when there are only a few of them.
  const barW = Math.max(1, Math.min(slot - gap, 48));

  // Label every bar when there is room, otherwise every 2nd, 5th, 10th...
  const fits = Math.max(2, Math.floor(pw / 28));
  const stride = [1, 2, 5, 10, 20, 50].find((s) => Math.ceil(n / s) <= fits) ?? 50;

  let bars = '';
  o.values.forEach((v, i) => {
    const h = (Math.max(0, v) / max) * ph;
    const x = M.l + (i + 0.5) * slot - barW / 2;
    const y = M.t + ph - h;
    bars += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" fill="${o.colors[i] ?? TEAL}"><title>${esc(o.labels[i] ?? '')}: ${formatPct(v)}</title></rect>`;
    if (i % stride === 0) {
      bars += `<text x="${(M.l + (i + 0.5) * slot).toFixed(2)}" y="${M.t + ph + 18}" text-anchor="middle">${esc(o.labels[i] ?? '')}</text>`;
    }
  });

  const ticks: [number, string][] = [[0, '0%'], [max / 2, tickPct(max / 2)], [max, tickPct(max)]];
  return open(W, H, o.title) + frame(W, H, o.title, o.xLabel, o.yLabel, ticks, max) + bars + '</svg>';
}

export interface DensityChartOptions {
  lam: number;
  t: number;
  xMax: number;
  xLabel: string;
  yLabel: string;
  title: string;
  width?: number;
  height?: number;
}

function niceStep(range: number, maxTicks: number): number {
  const steps = [0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100];
  return steps.find((s) => range / s <= maxTicks) ?? 100;
}

export function densityChart(o: DensityChartOptions): string {
  const W = o.width ?? 640;
  const H = o.height ?? 260;
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const yMax = o.lam * 1.1;
  const sx = (x: number) => M.l + (x / o.xMax) * pw;
  const sy = (y: number) => M.t + ph - (y / yMax) * ph;
  const f = (x: number) => o.lam * Math.exp(-o.lam * x);
  const pt = (x: number) => `${sx(x).toFixed(2)},${sy(f(x)).toFixed(2)}`;

  const curve: string[] = [];
  for (let i = 0; i <= 200; i++) curve.push(pt((i / 200) * o.xMax));

  const tt = Math.min(o.t, o.xMax);
  const area: string[] = [];
  for (let i = 0; i <= 100; i++) area.push(pt((i / 100) * tt));
  area.push(`${sx(tt).toFixed(2)},${sy(0)}`, `${sx(0)},${sy(0)}`);

  const step = niceStep(o.xMax, Math.max(3, Math.floor(pw / 64)));
  let xTicks = '';
  for (let x = 0; x <= o.xMax + 1e-9; x += step) {
    xTicks += `<text x="${sx(x).toFixed(2)}" y="${M.t + ph + 18}" text-anchor="middle">${Number(x.toFixed(2))}</text>`;
  }

  const lineX = sx(tt);
  const nearRight = lineX > W - M.r - 60;
  const ticks: [number, string][] = [[0, '0'], [o.lam / 2, (o.lam / 2).toFixed(2)], [o.lam, o.lam.toFixed(2)]];

  return (
    open(W, H, o.title) +
    frame(W, H, o.title, o.xLabel, o.yLabel, ticks, yMax) +
    `<polygon points="${area.join(' ')}" fill="${TEAL}" fill-opacity="0.3" />` +
    `<polyline points="${curve.join(' ')}" fill="none" stroke="${TEAL}" stroke-width="2" stroke-linejoin="round" />` +
    `<line x1="${lineX.toFixed(2)}" x2="${lineX.toFixed(2)}" y1="${M.t}" y2="${M.t + ph}" stroke="${INK}" stroke-dasharray="4 4" />` +
    `<text x="${(lineX + (nearRight ? -6 : 6)).toFixed(2)}" y="${M.t + 12}" text-anchor="${nearRight ? 'end' : 'start'}" fill="${INK}">t = ${Number(o.t.toFixed(2))} h</text>` +
    xTicks +
    '</svg>'
  );
}
