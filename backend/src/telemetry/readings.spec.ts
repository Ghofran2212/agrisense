import { describe, expect, it } from 'vitest';
import { invalidReason } from './readings.js';

const now = Date.parse('2026-12-29T12:00:00Z');
const iso = new Date(now).toISOString();

describe('reading validation', () => {
  it('accepts a valid reading', () => expect(invalidReason('SOIL_MOISTURE', 40, iso, now)).toBeNull());
  it('rejects a text value', () => expect(invalidReason('SOIL_MOISTURE', '40', iso, now)).toBe('value must be a number'));
  it('rejects NaN', () => expect(invalidReason('SOIL_MOISTURE', NaN, iso, now)).toBe('value must be a number'));
  it('rejects a value out of range', () => expect(invalidReason('AIR_HUMIDITY', 120, iso, now)).toBe('value out of range'));
  it('rejects a bad date', () => expect(invalidReason('WATER_FLOW', 5, 'yesterday', now)).toBe('recordedAt must be an ISO date'));
  it('rejects a future date', () => expect(invalidReason('WATER_FLOW', 5, new Date(now + 120000).toISOString(), now)).toBe('recordedAt is in the future'));
});
