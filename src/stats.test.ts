import { describe, expect, it } from 'vitest';
import {
  bayes,
  binomCdf,
  binomMean,
  binomVar,
  expCdf,
  expMean,
  expMedian,
  hyperCatchProb,
  hyperMean,
  hyperPmf,
  minScansFor,
} from './stats';

describe('hypergeometric', () => {
  it('catch probability', () => {
    expect(hyperCatchProb(60, 3, 10)).toBeCloseTo(0.42724, 4);
  });

  it('pmf values sum to 1', () => {
    const expected = [0.57276, 0.35798, 0.06575, 0.00351];
    const pmf = expected.map((_, x) => hyperPmf(x, 60, 3, 10));
    pmf.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 4));
    expect(pmf.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 4);
  });

  it('mean', () => {
    expect(hyperMean(60, 3, 10)).toBeCloseTo(0.5, 4);
  });

  it('scans needed for a 90% catch', () => {
    expect(minScansFor(60, 3, 0.9)).toBe(32);
    expect(minScansFor(60, 0, 0.9)).toBeNull();
  });
});

describe('binomial', () => {
  it('mean and variance', () => {
    expect(binomMean(400, 0.005)).toBeCloseTo(2, 4);
    expect(binomVar(400, 0.005)).toBeCloseTo(1.99, 4);
  });

  it('cdf', () => {
    expect(binomCdf(3, 400, 0.005)).toBeCloseTo(0.85758, 4);
  });
});

describe('bayes', () => {
  it('scanner flag posteriors', () => {
    const r = bayes(0.005, 0.95, 0.02);
    expect(r.pFlag).toBeCloseTo(0.02465, 4);
    expect(r.postFlag).toBeCloseTo(0.1927, 4);
    expect(r.postTwoFlags).toBeCloseTo(0.91895, 4);
  });
});

describe('exponential', () => {
  it('cdf, mean and median', () => {
    expect(expCdf(2, 0.4)).toBeCloseTo(0.55067, 4);
    expect(1 - expCdf(2, 0.4)).toBeCloseTo(0.44933, 4);
    expect(expMean(0.4)).toBeCloseTo(2.5, 4);
    expect(expMedian(0.4)).toBeCloseTo(1.73287, 4);
  });
});

describe('min scans edge cases', () => {
  it('counts a catch chance that lands exactly on 90%', () => {
    // Checked with exact fractions in Python: these hit 0.9 exactly.
    expect(minScansFor(60, 1, 0.9)).toBe(54);
    expect(minScansFor(40, 2, 0.9)).toBe(27);
    expect(minScansFor(20, 1, 0.9)).toBe(18);
    expect(minScansFor(60, 0, 0.9)).toBe(null);
  });
});
