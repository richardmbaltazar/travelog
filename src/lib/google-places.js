import fetch from 'node-fetch';

const GOOGLE_MAPS_API_KEY = process.env.MAPS_API_KEY;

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
        'displayName,formattedAddress,editorialSummary,types,location,rating,userRatingCount,businessStatus,googleMapsUri,websiteUri,photos,regularOpeningHours,priceLevel',
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Google Places API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}
