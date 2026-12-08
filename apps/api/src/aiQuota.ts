export function utcDay(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function summaryUsageId(readerId: string, date = new Date()) {
  return `${readerId}:${utcDay(date)}`;
}

export function nextUtcMidnight(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1)).toISOString();
}
