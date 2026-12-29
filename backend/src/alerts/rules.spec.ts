import { describe, expect, it } from 'vitest';
import { ALLOWED_FROM, adviceFor, inCooldown, isBreach, shouldEscalate } from './rules.js';

const now = new Date('2026-12-29T12:00:00Z');
const ago = (s: number) => new Date(now.getTime() - s * 1000);

describe('thresholds', () => {
  it('detects a value below the threshold', () => expect(isBreach('BELOW', 25, 10)).toBe(true));
  it('ignores a value equal to a low threshold', () => expect(isBreach('BELOW', 25, 25)).toBe(false));
  it('detects a value above the threshold', () => expect(isBreach('ABOVE', 38, 40)).toBe(true));
  it('ignores a normal value', () => expect(isBreach('ABOVE', 38, 30)).toBe(false));
  it('ignores a rule without threshold', () => expect(isBreach('BELOW', null, 0)).toBe(false));
});

describe('cooldown and escalation', () => {
  it('blocks a new alert during the cooldown', () => expect(inCooldown(ago(60), 300, now)).toBe(true));
  it('allows a new alert after the cooldown', () => expect(inCooldown(ago(301), 300, now)).toBe(false));
  it('has no cooldown without a previous resolution', () => expect(inCooldown(null, 300, now)).toBe(false));
  it('escalates a persistent incident', () => expect(shouldEscalate('WARNING', ago(900), 900, now)).toBe(true));
  it('does not escalate too early', () => expect(shouldEscalate('WARNING', ago(10), 900, now)).toBe(false));
  it('does not escalate a critical incident', () => expect(shouldEscalate('CRITICAL', ago(9999), 900, now)).toBe(false));
});

describe('incident transitions', () => {
  it('acknowledges only an open incident', () => expect(ALLOWED_FROM.ACKNOWLEDGED).toEqual(['OPEN']));
  it('never reopens or resolves twice', () => expect(ALLOWED_FROM.RESOLVED).not.toContain('RESOLVED'));
});

describe('advice', () => {
  it('suggests a leak inspection', () => expect(adviceFor('WATER_FLOW', 'ABOVE')).toContain('leak'));
  it('handles silent sensors', () => expect(adviceFor('SOIL_MOISTURE', 'MISSING')).toContain('network'));
});
