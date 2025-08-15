const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const lsKey = (city) => `dashboard:${encodeURIComponent(city.toLowerCase())}`;

function now() {
  return Date.now();
}

export function readDashboardFromCache(city) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(lsKey(city));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed;
  } catch {
    return null;
  }
}

export function writeDashboardToCache(city, data) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      lsKey(city),
      JSON.stringify({ fetchedAt: now(), data })
    );
  } catch {}
}

export function isStale(entry, maxAgeMs = ONE_DAY_MS) {
  if (!entry?.fetchedAt) return true;
  return now() - entry.fetchedAt > maxAgeMs;
}

export async function getDashboardWithCache(
  city,
  { revalidateMs = ONE_DAY_MS } = {}
) {
  const cached = readDashboardFromCache(city);
  if (cached && !isStale(cached, revalidateMs)) {
    return cached.data;
  }
  const res = await fetch(`/api/dashboard/${encodeURIComponent(city)}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    if (cached?.data) return cached.data;
    const j = await res.json().catch(() => ({}));
    throw new Error(j?.message || `Failed to fetch dashboard for ${city}`);
  }
  const data = await res.json();

  writeDashboardToCache(city, data);
  return data;
}

export function clearDashboardCache(city) {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(lsKey(city));
}
