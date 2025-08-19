import fetch from 'node-fetch';
import GoogleMapsPlace from '@/models/GoogleMapsPlace';
import { connectDB } from '@/lib/mongoose';

const GOOGLE_MAPS_API_KEY = process.env.MAPS_API_KEY;
const expireTime = new Date('2025-08-20T18:59:36.503Z');

export async function callSearchText(textQuery) {
  const encodedQuery = encodeURIComponent(textQuery);
  const url = `https://places.googleapis.com/v1/places:searchText?key=${GOOGLE_MAPS_API_KEY}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-FieldMask':
        'places.displayName,places.formattedAddress,places.id,places.attributions',
    },
    body: JSON.stringify({ textQuery }),
  });

  if (!response.ok) {
    throw new Error(`Google Places API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

export async function getPlaceDetails(placeId) {
  const encodedAddress = encodeURIComponent(placeId);
  const url = `https://places.googleapis.com/v1/places/${placeId}`;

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
    throw new Error(`Google Places API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

export async function getCachedPlaceDetails(placeId) {
  await connectDB();
  const cacheResult = await GoogleMapsPlace.findOne({ placeId: placeId });

  let result;

  if (!cacheResult) {
    result = await getPlaceDetails(placeId);
    const place = new GoogleMapsPlace({
      placeId: placeId,
      place: result,
    });
    await place.save();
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
      { placeId: placeId },
      { placeId: placeId, place: result, last_updated: Date.now() }
    );
  }
  const updatedCacheResult = await GoogleMapsPlace.findOne({
    placeId: placeId,
  });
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
