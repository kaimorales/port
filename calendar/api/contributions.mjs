import { parseCalendar } from '../parse.mjs';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://kmurakami.com');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const year = Number(new Intl.DateTimeFormat('en-US', {
    year: 'numeric', timeZone: 'America/New_York'
  }).format());
  try {
    const url = `https://github.com/users/kaimorales/contributions?from=${year}-01-01&to=${year}-12-31`;
    const response = await fetch(url, {
      headers: { 'Accept-Language': 'en-US', 'User-Agent': 'kmurakami.com contribution calendar' },
      signal: AbortSignal.timeout(6500)
    });
    if (!response.ok) throw new Error('GitHub unavailable');
    const contributions = parseCalendar(await response.text(), year);
    res.setHeader('Vercel-CDN-Cache-Control', 'public, max-age=15');
    return res.status(200).json({ contributions });
  } catch {
    return res.status(502).json({ error: 'Calendar unavailable' });
  }
}
