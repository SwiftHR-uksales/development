/** Completed calendar months, compared with the immediately preceding equal period. */
export function insightRanges(today, months) {
  const [year, month] = today.split('-').map(Number);
  const start = offset => new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10);
  const end = offset => new Date(Date.UTC(year, month - 1 + offset, 0)).toISOString().slice(0, 10);
  return {from: start(-months), to: end(0), previousFrom: start(-months * 2), previousTo: end(-months)};
}
/** No percentage is inferred from an absent or zero comparison baseline. */
export function metricChange(current, previous, mode = 'percent') {
  if (current == null || previous == null) return null;
  if (mode === 'points') return {value: current - previous, suffix: 'pp'};
  if (mode === 'count') return {value: current - previous, suffix: ''};
  if (previous === 0) return current === 0 ? {value: 0, suffix: '%'} : null;
  return {value: (current - previous) / previous * 100, suffix: '%'};
}
