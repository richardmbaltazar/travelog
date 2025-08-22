/* =========================================================
 * Shared utilities
 * ======================================================= */

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const lsKey = (city) =>
  `dashboard:${encodeURIComponent(String(city).toLowerCase())}`;

function now() {
  return Date.now();
}

export function isStale(entry, maxAgeMs = ONE_DAY_MS) {
  if (!entry?.fetchedAt) return true;
  return now() - entry.fetchedAt > maxAgeMs;
}

/* =========================================================
 * Dashboard cache
 * ======================================================= */

export function readDashboardFromCache(city) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(lsKey(city));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeDashboardToCache(city, data) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      lsKey(city),
      JSON.stringify({ fetchedAt: now(), data }),
    );
  } catch {}
}

export async function getDashboardWithCache(
  city,
  { revalidateMs = ONE_DAY_MS } = {},
) {
  const cached = readDashboardFromCache(city);
  if (cached && !isStale(cached, revalidateMs)) {
    return cached.data;
  }

  const res = await fetch(`/api/dashboard/${encodeURIComponent(city)}`, {
    cache: "no-store",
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
  if (typeof window === "undefined") return;
  localStorage.removeItem(lsKey(city));
}

/* =========================================================
 * Language phrases cache (by slug)
 * ======================================================= */

const langLsKey = (slug) =>
  `language:${encodeURIComponent(String(slug || "").toLowerCase())}`;

// Import your dataset (array of { language, slug, ... })
import languageDataset from "@/data/language-phrases.json";

export function readLanguageFromCache(slug) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(langLsKey(slug));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeLanguageToCache(slug, data) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      langLsKey(slug),
      JSON.stringify({ fetchedAt: now(), data }),
    );
  } catch {}
}

export function clearLanguageCache(slug) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(langLsKey(slug));
}

function lookupLocalLanguage(slug) {
  try {
    const s = String(slug || "").toLowerCase();
    const rec = Array.isArray(languageDataset)
      ? languageDataset.find((r) => String(r?.slug || "").toLowerCase() === s)
      : null;
    return rec ? { phrases: rec } : null;
  } catch {
    return null;
  }
}

/**
 * Fetch phrases from /api/language/[slug] with localStorage cache.
 */
export async function getLanguageWithCache(
  slug,
  { revalidateMs = ONE_DAY_MS } = {},
) {
  const cached = readLanguageFromCache(slug);
  if (cached && !isStale(cached, revalidateMs)) {
    return cached.data;
  }

  let data = null;

  // 1) Try live API
  try {
    const res = await fetch(`/api/language/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });

    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      const phrases = json?.phrases;
      if (
        phrases &&
        typeof phrases === "object" &&
        Object.keys(phrases).length > 0
      ) {
        data = json;
      }
    }
  } catch {}

  // 2) Fallback to dataset if API result was empty
  if (!data) {
    const local = lookupLocalLanguage(slug);
    if (local) data = local;
  }

  if (!data) {
    const prev = cached?.data;
    if (prev) return prev;
    throw new Error(`No language data for ${slug}`);
  }

  writeLanguageToCache(slug, data);
  return data;
}

/* =========================================================
 * Weather cache (current + forecast)
 * ======================================================= */

const TEN_MIN_MS = 10 * 60 * 1000;
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

const wCurKey = (city) =>
  `weather:current:${encodeURIComponent(String(city).toLowerCase())}`;

const wFcKey = (city, days) =>
  `weather:forecast:${encodeURIComponent(String(city).toLowerCase())}:${days}`;

function _readLS(key) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function _writeLS(key, data) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify({ fetchedAt: now(), data }));
  } catch {}
}

function _clearLS(key) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(key);
}

// Accept useful JSON even if status isn't 200
async function fetchJsonAllowing500(url) {
  const res = await fetch(url, { cache: "no-store" });
  let json = null;
  try {
    json = await res.json();
  } catch {}
  if (json && (json.current || json.forecast)) return json;
  if (!res.ok) {
    const msg = (json && (json.message || json.error)) || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

export async function getCurrentWeatherWithCache(
  city,
  { revalidateMs = TEN_MIN_MS } = {},
) {
  const key = wCurKey(city);
  const cached = _readLS(key);
  if (cached && !isStale(cached, revalidateMs)) {
    return cached.data;
  }

  try {
    const data = await fetchJsonAllowing500(
      `/api/weather/${encodeURIComponent(city)}/current`,
    );
    if (data?.current) {
      _writeLS(key, data);
      return data;
    }
    if (cached?.data) return cached.data;
    throw new Error(`Failed to fetch current weather for ${city}`);
  } catch (e) {
    if (cached?.data) return cached.data;
    throw e;
  }
}

export async function getForecastWeatherWithCache(
  city,
  days = 7,
  { revalidateMs = THREE_HOURS_MS } = {},
) {
  const key = wFcKey(city, days);
  const cached = _readLS(key);
  if (cached && !isStale(cached, revalidateMs)) {
    return cached.data;
  }

  try {
    const data = await fetchJsonAllowing500(
      `/api/weather/${encodeURIComponent(city)}/forecast/${days}`,
    );
    if (Array.isArray(data?.forecast?.forecastday)) {
      _writeLS(key, data);
      return data;
    }
    if (cached?.data) return cached.data;
    throw new Error(`Failed to fetch forecast for ${city}`);
  } catch (e) {
    if (cached?.data) return cached.data;
    throw e;
  }
}

export function clearCurrentWeatherCache(city) {
  _clearLS(wCurKey(city));
}
export function clearForecastWeatherCache(city, days = 7) {
  _clearLS(wFcKey(city, days));
}

/* =========================================================
 * Prep cache (reuses dashboard payload)
 * ======================================================= */

const prepLsKey = (city) =>
  `prep:${encodeURIComponent(String(city).toLowerCase())}`;

export function readPrepFromCache(city) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(prepLsKey(city));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writePrepToCache(city, data) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      prepLsKey(city),
      JSON.stringify({ fetchedAt: now(), data }),
    );
  } catch {}
}

export function clearPrepCache(city) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(prepLsKey(city));
}

export async function getPrepWithCache(
  city,
  { revalidateMs = ONE_DAY_MS } = {},
) {
  const prepCached = readPrepFromCache(city);
  if (prepCached && !isStale(prepCached, revalidateMs)) {
    return prepCached.data;
  }

  try {
    const raw = await getDashboardWithCache(city, { revalidateMs });
    writePrepToCache(city, raw);
    return raw;
  } catch (e) {
    if (prepCached?.data) return prepCached.data;
    const dashCached = readDashboardFromCache(city);
    if (dashCached?.data) {
      writePrepToCache(city, dashCached.data);
      return dashCached.data;
    }
    throw e;
  }
}

/* =========================================================
 * MAPS: Activities & Place Details cache (Food/Hotels/Places page)
 * ======================================================= */

// Keep keys compatible with your current page logic
const actsKey = (city, priceLevel, activityType = "restaurants") =>
  `maps:activities:${String(city).toLowerCase()}:${priceLevel || "all"}:${activityType}`;

const placeKey = (placeId) => `maps:place:${placeId}`;

function readLS(key) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function writeLS(key, data) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify({ fetchedAt: now(), data }));
  } catch {}
}
function isFresh(key, maxAgeMs = ONE_DAY_MS) {
  const obj = readLS(key);
  if (!obj?.fetchedAt) return false;
  return now() - obj.fetchedAt <= maxAgeMs;
}

/**
 * Fetch activities from /api/maps/activities/[city] with cache.
 * Headers:
 * - activityType (default 'restaurants')
 * - priceLevel (optional: 'inexpensive'|'moderate'|'expensive'|'very expensive')
 * - detailed (optional)
 */
export async function getActivitiesWithCache(
  city,
  {
    activityType = "restaurants",
    priceLevel = null,
    detailed = false,
    revalidateMs = ONE_DAY_MS,
  } = {},
) {
  const key = actsKey(city, priceLevel, activityType);
  if (isFresh(key, revalidateMs)) {
    const c = readLS(key);
    if (c?.data) return c.data;
  }

  const headers = { activityType };
  if (priceLevel) headers.priceLevel = priceLevel;
  if (detailed) headers.detailed = "true";

  const res = await fetch(`/api/maps/activities/${encodeURIComponent(city)}`, {
    cache: "no-store",
    headers,
  });

  if (!res.ok) {
    const cached = readLS(key)?.data;
    if (cached) return cached;
    const j = await res.json().catch(() => ({}));
    throw new Error(j?.message || `Activities request failed (${res.status})`);
  }

  const data = await res.json();
  writeLS(key, data);
  return data;
}

/**
 * Fetch place details from /api/maps/place/[placeId] with cache.
 * Returns the "place" object (j.place || j) and caches it.
 */
const THIRTY_DAYS_MS = 30 * ONE_DAY_MS;

export async function getPlaceDetailsWithCache(
  placeId,
  { revalidateMs = THIRTY_DAYS_MS } = {},
) {
  const key = placeKey(placeId);
  if (isFresh(key, revalidateMs)) {
    const c = readLS(key);
    if (c?.data) return c.data;
  }

  const res = await fetch(`/api/maps/place/${encodeURIComponent(placeId)}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    const cached = readLS(key)?.data;
    if (cached) return cached;
    const j = await res.json().catch(() => ({}));
    throw new Error(j?.message || `Place details failed (${res.status})`);
  }

  const j = await res.json();
  const place = j?.place || j;
  writeLS(key, place);
  return place;
}

export function clearActivitiesCache(
  city,
  priceLevel = null,
  type = "restaurants",
) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(actsKey(city, priceLevel, type));
}
export function clearPlaceDetailsCache(placeId) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(placeKey(placeId));
}
