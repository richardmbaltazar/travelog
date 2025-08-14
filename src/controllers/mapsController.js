import fetch from 'node-fetch';
import GoogleMapsPlace from '@/models/GoogleMapsPlace';
import { connectDB } from '@/lib/mongoose';

const GOOGLE_MAPS_API_KEY = process.env.MAPS_API_KEY;

/* ----------------------- Search Text -----------------------
   IMPORTANT: pass a **string** to this function, e.g. "restaurants in San Diego"
   We create { textQuery: "..." } here; do NOT pre-stringify the object.
---------------------------------------------------------------- */
/* ----------------------- Search Text (single page) ----------------------- */
export async function callSearchText(input) {
  const url = `https://places.googleapis.com/v1/places:searchText?key=${GOOGLE_MAPS_API_KEY}`;
  const payload = typeof input === 'string' ? { textQuery: input } : input;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask': [
        'places.displayName',
        'places.formattedAddress',
        'places.id',
        'places.rating',
        'places.userRatingCount',
        'places.priceLevel',
        'places.location',
        'places.photos',
        'nextPageToken',
      ].join(','),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Google Places API error: ${response.status} ${response.statusText} — ${body}`
    );
  }
  return response.json();
}

/* ----------------------- Search Text (ALL pages) ----------------------- */
export async function callSearchTextAll(
  input,
  { maxPages = 8, delayMs = 1200 } = {}
) {
  const base = typeof input === 'string' ? { textQuery: input } : { ...input };
  const all = [];
  let pageToken = null;

  for (let i = 0; i < maxPages; i++) {
    const payload = { ...base, pageSize: 20 };
    if (pageToken) payload.pageToken = pageToken;

    const page = await callSearchText(payload);
    if (Array.isArray(page?.places)) all.push(...page.places);

    pageToken = page?.nextPageToken || page?.nextPage || null;
    if (!pageToken) break;

    await new Promise((r) => setTimeout(r, delayMs));
  }

  // De-dupe by id (fall back to name|address)
  const seen = new Set();
  const deduped = [];
  for (const p of all) {
    const id =
      p.id ||
      p.placeId ||
      `${p.displayName?.text || p.name || ''}|${p.formattedAddress || p.vicinity || ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    deduped.push(p);
  }
  return { places: deduped };
}

/* ----------------------- Place Details ----------------------- */
export async function getPlaceDetails(placeId) {
  const url = `https://places.googleapis.com/v1/places/${placeId}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': [
        'displayName',
        'formattedAddress',
        'editorialSummary',
        'types',
        'location',
        'rating',
        'userRatingCount',
        'businessStatus',
        'googleMapsUri',
        'websiteUri',
        'photos.name',
        'regularOpeningHours',
        'priceLevel',
      ].join(','),
    },
  });

  if (!response.ok) {
    throw new Error(
      `Google Places API error: ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

/* ----------------------- Cached details (Mongo) ----------------------- */
export async function getCachedPlaceDetails(placeId) {
  await connectDB();

  const extractPlace = (docOrObj) =>
    docOrObj?.place ? docOrObj.place : docOrObj;

  const fetchAndCache = async () => {
    const fresh = await getPlaceDetails(placeId);
    await GoogleMapsPlace.updateOne(
      { placeId },
      { $set: { placeId, place: fresh, last_updated: new Date() } },
      { upsert: true }
    );
    return fresh;
  };

  // Read cache
  const cache = await GoogleMapsPlace.findOne({ placeId }).lean();

  // Nothing cached → fetch & store
  if (!cache) {
    const fresh = await fetchAndCache();
    return extractPlace(fresh);
  }

  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);

  const lastUpdated = cache.last_updated ? new Date(cache.last_updated) : null;
  const invalidDate = !lastUpdated || Number.isNaN(lastUpdated.getTime());
  const isStale = !invalidDate && lastUpdated.getTime() < lastMonth.getTime();

  if (invalidDate || isStale) {
    const fresh = await fetchAndCache();
    return extractPlace(fresh);
  }

  // Fresh enough → return cached
  return extractPlace(cache);
}

/**
 * Given an array of search results (each with .id or .placeId),
 * returns an array of detailed "place" objects (plain JSON).
 */
export async function getMultiplePlaceDetails(
  places,
  { concurrency = 6 } = {}
) {
  await connectDB();

  const ids = (places || []).map((p) => p?.id || p?.placeId).filter(Boolean);

  const out = [];
  // Simple concurrency limiter
  for (let i = 0; i < ids.length; i += concurrency) {
    const slice = ids.slice(i, i + concurrency);
    const batch = await Promise.all(
      slice.map((id) => getCachedPlaceDetails(id).catch(() => null))
    );
    out.push(...batch.filter(Boolean));
  }
  return out;
}
