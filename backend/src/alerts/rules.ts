export type RuleType = 'BELOW' | 'ABOVE' | 'MISSING';
export type IncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';

export function isBreach(type: RuleType, threshold: number | null, value: number): boolean {
  if (threshold === null) return false;
  if (type === 'BELOW') return value < threshold;
  if (type === 'ABOVE') return value > threshold;
  return false; // MISSING is evaluated from silence, not from a value
}

export function inCooldown(resolvedAt: Date | null, cooldownSeconds: number, now = new Date()): boolean {
  return resolvedAt !== null && now.getTime() - resolvedAt.getTime() < cooldownSeconds * 1000;
}

export function shouldEscalate(severity: Severity, openedAt: Date, escalateSeconds: number, now = new Date()): boolean {
  return severity !== 'CRITICAL' && now.getTime() - openedAt.getTime() >= escalateSeconds * 1000;
}

/** Statuses from which an incident may move to the target status. */
export const ALLOWED_FROM: Record<'ACKNOWLEDGED' | 'RESOLVED', IncidentStatus[]> = {
  ACKNOWLEDGED: ['OPEN'],
  RESOLVED: ['OPEN', 'ACKNOWLEDGED'],
};

export const ADVICE: Record<string, string> = {
  'SOIL_MOISTURE:BELOW': 'Schedule irrigation for this zone and check the soil sensor.',
  'AIR_TEMPERATURE:ABOVE': 'Irrigate early or late in the day and protect sensitive crops from heat.',
  'WATER_FLOW:ABOVE': 'Inspect pipes and valves for a leak.',
  'RESERVOIR_LEVEL:BELOW': 'Refill the reservoir and postpone non-essential irrigation.',
};
export const adviceFor = (metric: string, type: RuleType) =>
  type === 'MISSING' ? 'Check the power and network of the sensor.' : (ADVICE[metric + ':' + type] ?? 'Inspect the zone.');
