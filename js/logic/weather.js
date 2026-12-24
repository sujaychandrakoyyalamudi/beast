/* Local weather for the walk and heat advice. Optional and off by default.
   Uses Open-Meteo (free, no key, no account). Only a position rounded to about 1 km is sent, and only
   when the user switched weather on. The last answer is kept for 30 minutes and shown offline. */
import { GUIDE } from '../data/program.js';

const KEY = 'beast:wx';
const MAX_AGE = 30 * 60 * 1000;
const r2 = (x) => Math.round(x * 100) / 100;
/** A position as the app keeps it: two decimals, about 1 km. The forecast needs no more, so no more is stored. */
export const roundPos = (x) => (typeof x === 'number' && Number.isFinite(x) ? r2(x) : null);

const TEXT = [
  [[0], 'Clear'],
  [[1, 2], 'Partly cloudy'],
  [[3], 'Cloudy'],
  [[45, 48], 'Fog'],
  [[51, 53, 55, 56, 57], 'Drizzle'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'Rain'],
  [[71, 73, 75, 77, 85, 86], 'Snow'],
  [[95, 96, 99], 'Thunderstorm'],
];
export const skyText = (code) => (TEXT.find(([codes]) => codes.includes(code)) || [null, ''])[1];
export const isWet = (code) => code >= 51;

function cached() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    return c && typeof c === 'object' ? c : null;
  } catch {
    return null;
  }
}

/** The stored reading for this place, however old (or null). */
export function lastWeather(settings) {
  const c = cached();
  return c && c.lat === r2(settings.lat) && c.lon === r2(settings.lon) ? c : null;
}

/** Fresh reading when online, else the stored one. Never throws. Temperatures are in Fahrenheit. */
export async function getWeather(settings, { force = false } = {}) {
  if (!settings.weather || settings.lat == null || settings.lon == null) return null;
  const lat = r2(settings.lat);
  const lon = r2(settings.lon);
  const old = lastWeather(settings);
  if (old && !force && Date.now() - old.at < MAX_AGE) return old;
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&current=temperature_2m,apparent_temperature,weather_code,is_day' +
      '&daily=temperature_2m_max,apparent_temperature_max,sunrise,sunset' +
      '&temperature_unit=fahrenheit&timezone=auto&forecast_days=1';
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(url, { signal: ctl.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
    clearTimeout(timer);
    if (!res.ok) throw new Error('weather ' + res.status);
    const j = await res.json();
    const cur = j.current || {};
    const day = j.daily || {};
    if (typeof cur.temperature_2m !== 'number') throw new Error('weather format');
    const hm = (iso) => (typeof iso === 'string' && iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '');
    const wx = {
      at: Date.now(),
      lat,
      lon,
      temp: Math.round(cur.temperature_2m),
      feels: Math.round(typeof cur.apparent_temperature === 'number' ? cur.apparent_temperature : cur.temperature_2m),
      code: Number(cur.weather_code) || 0,
      isDay: cur.is_day !== 0,
      hi: Array.isArray(day.temperature_2m_max) ? Math.round(day.temperature_2m_max[0]) : null,
      hiFeels: Array.isArray(day.apparent_temperature_max) ? Math.round(day.apparent_temperature_max[0]) : null,
      sunrise: Array.isArray(day.sunrise) ? hm(day.sunrise[0]) : '',
      sunset: Array.isArray(day.sunset) ? hm(day.sunset[0]) : '',
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(wx));
    } catch {
      /* fine: just not cached */
    }
    return wx;
  } catch {
    return old;
  }
}

/** Which line of the heat table applies to a feels-like temperature (Fahrenheit). */
export function heatRule(feelsF) {
  const i = feelsF >= 103 ? 3 : feelsF >= 90 ? 2 : feelsF >= 80 ? 1 : 0;
  return { level: i, rule: GUIDE.heat[i].rule };
}

/** Find places by name. Returns [{ name, region, country, lat, lon }]; throws when offline. */
export async function findPlaces(query) {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('search ' + res.status);
  const j = await res.json();
  return (j.results || []).map((x) => ({ name: x.name, region: x.admin1 || '', country: x.country_code || x.country || '', lat: x.latitude, lon: x.longitude }));
}

export const tempText = (f, imperial) => (imperial ? `${Math.round(f)}°F` : `${Math.round(((f - 32) * 5) / 9)}°C`);
