/** Width of one chart point: about 100 points per period, never less than a minute. */
export const bucketSeconds = (from: Date, to: Date) => Math.max(60, Math.ceil((to.getTime() - from.getTime()) / 100_000));

/**
 * ESTIMATE, not a measurement.
 * baseline (L) = baselineLpm (L/min) x observed sensor-minutes
 * estimated saving (L) = baseline - consumption; negative means more water than the baseline.
 */
export function waterIndicators(consumedLiters: number, observedMinutes: number, baselineLpm: number) {
  const baselineLiters = baselineLpm * observedMinutes;
  return {
    consumedLiters: round(consumedLiters),
    observedMinutes: round(observedMinutes),
    baselineLpm,
    baselineLiters: round(baselineLiters),
    estimatedSavingLiters: round(baselineLiters - consumedLiters),
    averageLpm: observedMinutes ? round(consumedLiters / observedMinutes) : 0,
  };
}
const round = (n: number) => Math.round(n * 100) / 100;

/** Quotes a CSV cell and neutralizes spreadsheet formulas. */
export function csvCell(value: unknown): string {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
