// Pure probability functions used by the planner. No DOM access in here.

const MAX_FACT = 1200;

// logFact[i] = ln(i!), built as a running sum so large factorials never overflow.
const logFact = new Float64Array(MAX_FACT + 1);
for (let i = 1; i <= MAX_FACT; i++) {
  logFact[i] = logFact[i - 1] + Math.log(i);
}

export function logComb(n: number, k: number): number {
  if (k < 0 || n < 0 || k > n) return -Infinity;
  return logFact[n] - logFact[k] - logFact[n - k];
}

// Hypergeometric: N items, D defective, sample n without replacement.

export function hyperPmf(x: number, N: number, D: number, n: number): number {
  return Math.exp(logComb(D, x) + logComb(N - D, n - x) - logComb(N, n));
}

export function hyperCatchProb(N: number, D: number, n: number): number {
  return 1 - hyperPmf(0, N, D, n);
}

export function hyperMean(N: number, D: number, n: number): number {
  return (n * D) / N;
}

export function minScansFor(N: number, D: number, target: number): number | null {
  if (D <= 0) return null;
  // Small tolerance so a probability that is exactly the target (like 0.9)
  // still counts when floating point lands a hair under it.
  for (let n = 1; n <= N; n++) {
    if (hyperCatchProb(N, D, n) >= target - 1e-9) return n;
  }
  return null;
}

export function binomApproxCatch(N: number, D: number, n: number): number {
  return 1 - Math.pow(1 - D / N, n);
}

// Binomial: n independent trials, success chance p.

export function binomPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logComb(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function binomCdf(k: number, n: number, p: number): number {
  let sum = 0;
  const top = Math.min(k, n);
  for (let i = 0; i <= top; i++) sum += binomPmf(i, n, p);
  return Math.min(1, sum);
}

export function binomMean(n: number, p: number): number {
  return n * p;
}

export function binomVar(n: number, p: number): number {
  return n * p * (1 - p);
}

// Bayes' rule for a scanner with sensitivity `sens` and false alarm rate `fa`.

export interface BayesResult {
  pFlag: number;
  postFlag: number;
  postTwoFlags: number;
  postNoFlag: number;
}

export function bayes(p: number, sens: number, fa: number): BayesResult {
  const pFlag = sens * p + fa * (1 - p);
  const twoFlags = sens * sens * p + fa * fa * (1 - p);
  const pNoFlag = (1 - sens) * p + (1 - fa) * (1 - p);
  return {
    pFlag,
    postFlag: pFlag > 0 ? (sens * p) / pFlag : 0,
    postTwoFlags: twoFlags > 0 ? (sens * sens * p) / twoFlags : 0,
    postNoFlag: pNoFlag > 0 ? ((1 - sens) * p) / pNoFlag : 0,
  };
}

// Exponential with rate lam.

export function expCdf(t: number, lam: number): number {
  return 1 - Math.exp(-lam * t);
}

export function expPdf(x: number, lam: number): number {
  return lam * Math.exp(-lam * x);
}

export function expMean(lam: number): number {
  return 1 / lam;
}

export function expMedian(lam: number): number {
  return Math.LN2 / lam;
}
