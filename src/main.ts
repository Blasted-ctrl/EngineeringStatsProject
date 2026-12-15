import './style.css';
import {
  bayes,
  binomApproxCatch,
  binomCdf,
  binomMean,
  binomPmf,
  binomVar,
  expCdf,
  expMean,
  expMedian,
  hyperCatchProb,
  hyperMean,
  hyperPmf,
  minScansFor,
} from './stats';
import { barChart, densityChart, formatPct } from './charts';

const TEAL = '#0f766e';
const ORANGE = '#c2410c';

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

function slider(id: string): HTMLInputElement {
  return byId<HTMLInputElement>(id);
}

function setText(id: string, text: string): void {
  byId(id).textContent = text;
}

// Writes the value shown next to a slider and keeps screen readers in sync.
function showValue(input: HTMLInputElement, text: string): void {
  setText(`${input.id}-value`, text);
  input.setAttribute('aria-valuetext', text);
}

// Charts are drawn at the container's own width so text stays readable on phones.
function chartWidth(box: HTMLElement): number {
  const w = box.clientWidth || 640;
  return Math.round(Math.min(640, Math.max(300, w)));
}

const pctLabel = (v: number) => `${(v * 100).toFixed(1)}%`;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

// 1. Pallet audit (hypergeometric)
function renderAudit(): void {
  const palletEl = slider('audit-pallet');
  const badEl = slider('audit-bad');
  const scansEl = slider('audit-scans');

  const N = Number(palletEl.value);
  badEl.max = String(Math.min(20, N));
  scansEl.max = String(N);
  const D = Math.min(Number(badEl.value), N);
  const n = Math.min(Math.max(Number(scansEl.value), 1), N);
  badEl.value = String(D);
  scansEl.value = String(n);

  showValue(palletEl, String(N));
  showValue(badEl, String(D));
  showValue(scansEl, String(n));

  const minScans = minScansFor(N, D, 0.9);
  setText('audit-catch', formatPct(hyperCatchProb(N, D, n)));
  setText('audit-mean', hyperMean(N, D, n).toFixed(2));
  setText('audit-min', minScans === null ? '–' : String(minScans));
  setText('audit-approx', formatPct(binomApproxCatch(N, D, n)));

  const xs = range(Math.min(n, D) + 1);
  const box = byId('audit-chart');
  box.innerHTML = barChart({
    values: xs.map((x) => hyperPmf(x, N, D, n)),
    labels: xs.map(String),
    colors: xs.map((x) => (x === 0 ? ORANGE : TEAL)),
    xLabel: 'Bad cartons found',
    yLabel: 'Probability',
    title: 'Probability of finding each number of bad cartons',
    width: chartWidth(box),
  });
}

// 2. Mis-picks per shift (binomial)
function renderShift(): void {
  const ordersEl = slider('shift-orders');
  const rateEl = slider('shift-rate');
  const limitEl = slider('shift-limit');

  const n = Number(ordersEl.value);
  const p = Number(rateEl.value) / 1000;
  const k = Number(limitEl.value);

  showValue(ordersEl, String(n));
  showValue(rateEl, pctLabel(p));
  showValue(limitEl, String(k));

  const mean = binomMean(n, p);
  const sd = Math.sqrt(binomVar(n, p));
  const cdf = binomCdf(k, n, p);
  setText('shift-mean', mean.toFixed(2));
  setText('shift-sd', sd.toFixed(2));
  setText('shift-ok', formatPct(cdf));
  setText('shift-alert', formatPct(1 - cdf));

  const xMax = Math.min(n, Math.max(k + 3, Math.ceil(mean + 4 * sd)));
  const xs = range(xMax + 1);
  const box = byId('shift-chart');
  box.innerHTML = barChart({
    values: xs.map((x) => binomPmf(x, n, p)),
    labels: xs.map(String),
    colors: xs.map((x) => (x <= k ? TEAL : ORANGE)),
    xLabel: 'Mis-picks in one shift',
    yLabel: 'Probability',
    title: 'Probability of each number of mis-picks in one shift',
    width: chartWidth(box),
  });
}

// 3. Scanner flags (Bayes)
function formatCount(v: number): string {
  return v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US');
}

function renderScanner(): void {
  const baseEl = slider('scan-base');
  const sensEl = slider('scan-sens');
  const faEl = slider('scan-fa');

  const p = Number(baseEl.value) / 1000;
  const sens = Number(sensEl.value) / 1000;
  const fa = Number(faEl.value) / 1000;

  showValue(baseEl, pctLabel(p));
  showValue(sensEl, pctLabel(sens));
  showValue(faEl, pctLabel(fa));

  const r = bayes(p, sens, fa);
  setText('scan-pflag', formatPct(r.pFlag));
  setText('scan-post', formatPct(r.postFlag));
  setText('scan-post2', formatPct(r.postTwoFlags));
  setText('scan-miss', formatPct(r.postNoFlag));

  const total = 10000;
  const wrongFlag = total * sens * p;
  const wrongClear = total * (1 - sens) * p;
  const fineFlag = total * fa * (1 - p);
  const fineClear = total * (1 - fa) * (1 - p);
  const cells: [string, number][] = [
    ['t-wrong-flag', wrongFlag],
    ['t-wrong-clear', wrongClear],
    ['t-wrong-total', wrongFlag + wrongClear],
    ['t-fine-flag', fineFlag],
    ['t-fine-clear', fineClear],
    ['t-fine-total', fineFlag + fineClear],
    ['t-all-flag', wrongFlag + fineFlag],
    ['t-all-clear', wrongClear + fineClear],
    ['t-all-total', total],
  ];
  cells.forEach(([id, v]) => setText(id, formatCount(v)));
}

// 4. Conveyor jams (exponential)
function renderJams(): void {
  const rateEl = slider('jam-rate');
  const windowEl = slider('jam-window');

  const lam = Number(rateEl.value) / 20;
  const t = Number(windowEl.value) / 4;

  showValue(rateEl, lam.toFixed(2));
  showValue(windowEl, t.toFixed(2));

  const pJam = expCdf(t, lam);
  setText('jam-clean', formatPct(1 - pJam));
  setText('jam-any', formatPct(pJam));
  setText('jam-mean', `${expMean(lam).toFixed(2)} h`);
  setText('jam-median', `${expMedian(lam).toFixed(2)} h`);

  const box = byId('jam-chart');
  box.innerHTML = densityChart({
    lam,
    t,
    xMax: Math.max(4 / lam, 1.25 * t),
    xLabel: 'Hours until the next jam',
    yLabel: 'Density',
    title: 'Density of the time until the next jam, with the chance of a jam within t hours shaded',
    width: chartWidth(box),
  });
}

const sections: [string[], () => void][] = [
  [['audit-pallet', 'audit-bad', 'audit-scans'], renderAudit],
  [['shift-orders', 'shift-rate', 'shift-limit'], renderShift],
  [['scan-base', 'scan-sens', 'scan-fa'], renderScanner],
  [['jam-rate', 'jam-window'], renderJams],
];

for (const [ids, render] of sections) {
  ids.forEach((id) => slider(id).addEventListener('input', render));
  render();
}

// Redraw charts at the new width when the window is resized.
let lastWidth = 0;
let frame = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const w = byId('audit-chart').clientWidth;
    if (w === lastWidth) return;
    lastWidth = w;
    renderAudit();
    renderShift();
    renderJams();
  });
});
