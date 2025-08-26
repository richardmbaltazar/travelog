// controllers/mapsController.js
import fetch from 'node-fetch';
import GoogleMapsPlace from '@/models/GoogleMapsPlace';
import { connectDB } from '@/lib/mongoose';
import { verifyUser } from '@/lib/firebase-admin';
import { MapsPageToken } from '@/lib/TTLcache';
import { HTTPError } from '@/lib/errors';

const GOOGLE_MAPS_API_KEY = process.env.MAPS_API_KEY;
const expireTime = new Date('2025-08-20T18:59:36.503Z');

export async function callSearchText(
  authHeader,
  requestPayload,
  { nextPage = true } = {}
) {
  const uid = await verifyUser(authHeader);

  const queryKey = JSON.stringify({
    uid,
    textQuery: requestPayload?.textQuery,
    pageSize: requestPayload?.pageSize,
    priceLevels: requestPayload?.priceLevels || [],
  });

  if (nextPage) {
    requestPayload.pageToken = await MapsPageToken.get(queryKey);
    if (requestPayload.pageToken == 'None') {
      MapsPageToken.set(queryKey, undefined, 0);
      return [];
    }
  }

  const url = `https://places.googleapis.com/v1/places:searchText?key=${GOOGLE_MAPS_API_KEY}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask':
        'places.displayName,places.formattedAddress,places.id,places.attributions,nextPageToken',
    },
    body: JSON.stringify(requestPayload),
  });

  if (!response.ok) {
    throw new HTTPError(
      `Google Places API error: ${response.statusText} - ${response.body}`,
      response.status || 500
    );
  }

  const data = await response.json();
  if (data.nextPageToken === undefined) data.nextPageToken = 'None';

  MapsPageToken.set(queryKey, data.nextPageToken, 7200000, 2000);
  console.log('maps pagination token:', await MapsPageToken.get(queryKey));

  return data;
}

export async function getPlaceDetails(placeId) {
  const url = `https://places.googleapis.com/v1/places/${placeId}`;
  console.log(url);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask':
        'displayName,formattedAddress,editorialSummary,types,location,rating,userRatingCount,businessStatus,googleMapsUri,websiteUri,photos,regularOpeningHours,priceLevel,priceRange',
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
    },
  });

  if (!response.ok) {
    throw new HTTPError(
      `Google Places API error: ${response.statusText}`,
      response.status || 500
    );
  }

  const data = await response.json();
  console.log(data);
  return data;
}

export async function getCachedPlaceDetails(placeId) {
  await connectDB();
  const cacheResult = await GoogleMapsPlace.findOne({ placeId });

  let result;

  if (!cacheResult) {
    result = await getPlaceDetails(placeId);
    const place = await GoogleMapsPlace.findOneAndUpdate(
      { placeId },
      { $setOnInsert: { placeId, place: result, last_updated: Date.now() } },
      { new: true, upsert: true }
    );
    return place;
  } else {
    result = cacheResult.place;
  }

  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);

  if (
    cacheResult.last_updated.getTime() < lastMonth.getTime() ||
    cacheResult.last_updated.getTime() < expireTime.getTime()
  ) {
    console.log(`Cache miss on ${placeId}`);
    result = await getPlaceDetails(placeId);
    await GoogleMapsPlace.replaceOne(
      { placeId },
      { placeId, place: result, last_updated: Date.now() }
    );
  }

  const updatedCacheResult = await GoogleMapsPlace.findOne({ placeId });
  return updatedCacheResult;
}

export async function getMultiplePlaceDetails(places) {
  const result = [];
  for (const place of places) {
    const curr = await getCachedPlaceDetails(place.id);
    result.push(curr);
  }
  return result;
}

export async function checkPlaceExists(placeId) {
  await connectDB();
  const cacheResult = await GoogleMapsPlace.findOne({ placeId });
  if (cacheResult) {
    return true;
  }

  const url = `https://places.googleapis.com/v1/places/${placeId}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask': 'id',
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
    },
  });

  return response.ok;
}
