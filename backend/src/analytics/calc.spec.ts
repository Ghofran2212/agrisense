import { describe, expect, it } from 'vitest';
import { bucketSeconds, csvCell, waterIndicators } from './calc.js';

describe('resource calculations', () => {
  it('computes baseline and estimated saving', () => expect(waterIndicators(100, 10, 15)).toMatchObject({ baselineLiters: 150, estimatedSavingLiters: 50, averageLpm: 10 }));
  it('reports overconsumption as negative', () => expect(waterIndicators(200, 10, 15).estimatedSavingLiters).toBe(-50));
  it('handles a period without data', () => expect(waterIndicators(0, 0, 15).averageLpm).toBe(0));
  it('keeps at least one minute per point', () => expect(bucketSeconds(new Date(0), new Date(600_000))).toBe(60));
  it('widens points for long periods', () => expect(bucketSeconds(new Date(0), new Date(86_400_000))).toBe(864));
});

describe('CSV export', () => {
  it('escapes quotes', () => expect(csvCell('a"b')).toBe('"a""b"'));
  it('neutralizes formulas', () => expect(csvCell('=1+1')).toBe('"\'=1+1"'));
  it('keeps negative numbers', () => expect(csvCell(-5)).toBe('"-5"'));
});
