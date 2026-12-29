export type Metric = 'SOIL_MOISTURE' | 'AIR_TEMPERATURE' | 'AIR_HUMIDITY' | 'WATER_FLOW' | 'RESERVOIR_LEVEL';

/** Physically plausible limits, in the unit of each metric (%, °C, %, L/min, %). */
export const LIMITS: Record<Metric, [number, number]> = {
  SOIL_MOISTURE: [0, 100],
  AIR_TEMPERATURE: [-20, 70],
  AIR_HUMIDITY: [0, 100],
  WATER_FLOW: [0, 1000],
  RESERVOIR_LEVEL: [0, 100],
};

export const MAX_FUTURE_MS = 60_000;

/** Returns why a reading is invalid, or null when it is acceptable. */
export function invalidReason(metric: Metric, value: unknown, recordedAt: unknown, now = Date.now()): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'value must be a number';
  const [min, max] = LIMITS[metric];
  if (value < min || value > max) return 'value out of range';
  if (typeof recordedAt !== 'string' || Number.isNaN(Date.parse(recordedAt))) return 'recordedAt must be an ISO date';
  if (Date.parse(recordedAt) > now + MAX_FUTURE_MS) return 'recordedAt is in the future';
  return null;
}
