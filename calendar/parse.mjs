// Match tooltips by ID because GitHub groups its calendar cells by weekday.
export function parseCalendar(html, year) {
  const counts = new Map();
  for (const [, id, value] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi)) {
    counts.set(id, value.toLowerCase() === 'no' ? 0 : Number(value.replaceAll(',', '')));
  }
  const days = new Map();
  for (const [cell] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="([^"]+)"/)[1];
    const id = cell.match(/\bid="([^"]+)"/)?.[1];
    days.set(date, counts.get(id));
  }
  const start = Date.UTC(year, 0, 1);
  const length = (Date.UTC(year + 1, 0, 1) - start) / 86400000;
  return Array.from({ length }, (_, i) => {
    const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
    const count = days.get(date);
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Incomplete calendar');
    return { date, count };
  });
}
