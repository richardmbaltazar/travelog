import {
  callSearchText,
  getMultiplePlaceDetails,
} from '@/controllers/mapsController';

// price levels: PRICE_LEVEL_FREE, PRICE_LEVEL_INEXPENSIVE, PRICE_LEVEL_MODERATE, PRICE_LEVEL_EXPENSIVE, PRICE_LEVEL_VERY_EXPENSIVE

export async function GET(request, { params }) {
  const { city } = await params;

  if (!city) {
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authHeader = request.headers.get('authorization') || '';
  const priceHeader = request.headers.get('priceLevel') || '';
  // activities: restaurants, food, hotels, lodging, places, things to do, tourist attractions, attractions, points of interest
  const activityTypeHeader = request.headers.get('activityType') || '';

  let activity = 'things to do';
  let priceLevels = [];
  if (priceHeader)
    priceLevels = priceHeader
      .split(',')
      .map((price) => price.trim())
      .filter(Boolean);
  if (activityTypeHeader) activity = `${activityTypeHeader}`;

  const requestPayload = {
    textQuery: `${activity} in ${city}`,
    pageSize: 20,
  };
  if (priceLevels.length > 0) requestPayload.priceLevels = priceLevels;

  try {
    const searchResult = await callSearchText(authHeader, requestPayload);

    const places = searchResult?.places || [];
    const detailedPlaces = await getMultiplePlaceDetails(places);

    if (!places || !detailedPlaces)
      throw new Error('Failed to retrieve places');

    return new Response(
      JSON.stringify({
        places: detailedPlaces,
        nextPageToken: searchResult?.nextPageToken,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
