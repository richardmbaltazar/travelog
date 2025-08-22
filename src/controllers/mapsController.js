// lib/places.js
// Using Next.js built-in fetch (no node-fetch import needed)

import GoogleMapsPlace from "@/models/GoogleMapsPlace";
import { connectDB } from "@/lib/mongoose";
import { verifyUser } from "@/lib/firebase-admin";
import { MapsPageToken } from "@/lib/TTLcache";
import { HTTPError } from "@/lib/errors";

const GOOGLE_MAPS_API_KEY = process.env.MAPS_API_KEY;
const PLACES_BASE = "https://places.googleapis.com/v1";

// Force refresh cache entries older than this moment
const expireTime = new Date("2025-08-20T18:59:36.503Z");

function buildCursorKey(uid, city = "", activity = "") {
  const c = (city || "").toLowerCase().trim();
  const a = (activity || "").toLowerCase().trim();
  return `maps:cursor:${uid}:${c}:${a}`;
}

/**
 * Places Text Search (v1) with field mask.
 * Expects a RAW Firebase token (no "Bearer ").
 */
export async function callSearchText(
  authHeader,
  requestPayload,
  { nextPage = false, city = "", activity = "" } = {},
) {
  if (!GOOGLE_MAPS_API_KEY) throw new HTTPError("Missing MAPS_API_KEY", 500);

  const uid = await verifyUser(authHeader);
  if (!uid) throw new HTTPError("Unauthorized", 401);

  const cursorKey = buildCursorKey(uid, city, activity);
  const url = `${PLACES_BASE}/places:searchText?key=${GOOGLE_MAPS_API_KEY}`;

  if (nextPage) {
    const token = await MapsPageToken.get(cursorKey);
    if (!token || token === "None") {
      MapsPageToken.set(cursorKey, undefined, 0);
      return { places: [], nextPageToken: "None" };
    }
    requestPayload.pageToken = token;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Must include top-level nextPageToken
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.primaryType,places.primaryTypeDisplayName,places.types,places.priceLevel,places.photos,nextPageToken",
    },
    body: JSON.stringify(requestPayload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const e = new HTTPError(
      `Places search failed: ${res.status}`,
      res.status || 500,
    );
    e.body = text;
    throw e;
  }

  const data = await res.json();
  const next = data?.nextPageToken ?? "None";

  // 2h TTL with small jitter
  MapsPageToken.set(cursorKey, next, 7200000, 2000);

  return { ...data, nextPageToken: next };
}

/**
 * Low-level Places Details (v1)
 */
export async function getPlaceDetails(placeId) {
  if (!GOOGLE_MAPS_API_KEY) throw new HTTPError("Missing MAPS_API_KEY", 500);

  const url = `${PLACES_BASE}/places/${encodeURIComponent(placeId)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-FieldMask":
        "id,displayName,formattedAddress,editorialSummary,types,location,rating,userRatingCount,businessStatus,googleMapsUri,websiteUri,photos,regularOpeningHours,priceLevel,priceRange,internationalPhoneNumber,primaryType,primaryTypeDisplayName",
      "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const e = new HTTPError(
      `Places details failed: ${res.status}`,
      res.status || 500,
    );
    e.body = text;
    throw e;
  }

  return res.json();
}

/**
 * Cached details in Mongo (GoogleMapsPlace collection).
 * Returns a plain place object.
 */
export async function getCachedPlaceDetails(placeId) {
  await connectDB();
  const cacheResult = await GoogleMapsPlace.findOne({ placeId });

  const needsRefresh = (doc) => {
    if (!doc?.last_updated) return true;
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const t = doc.last_updated.getTime();
    return t < lastMonth.getTime() || t < expireTime.getTime();
  };

  if (!cacheResult) {
    const fresh = await getPlaceDetails(placeId);
    await new GoogleMapsPlace({ placeId, place: fresh }).save();
    return fresh;
  }

  if (needsRefresh(cacheResult)) {
    const fresh = await getPlaceDetails(placeId);
    await GoogleMapsPlace.replaceOne(
      { placeId },
      { placeId, place: fresh, last_updated: Date.now() },
    );
    return fresh;
  }

  return cacheResult.place;
}

/**
 * Batch details with caching
 */
export async function getMultiplePlaceDetails(places) {
  const out = [];
  for (const p of places) {
    const id = p?.id || p?.name?.split("/")?.pop();
    if (!id) continue;
    const detail = await getCachedPlaceDetails(id);
    out.push(detail);
  }
  return out;
}

/**
 * Existence check by id
 */
export async function checkPlaceExists(placeId) {
  await connectDB();
  const cacheResult = await GoogleMapsPlace.findOne({ placeId });
  if (cacheResult) return true;

  if (!GOOGLE_MAPS_API_KEY) return false;

  const url = `${PLACES_BASE}/places/${encodeURIComponent(placeId)}`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-FieldMask": "id",
      "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
    },
  });
  return res.ok;
}
