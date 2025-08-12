import {
  callSearchText,
  getMultiplePlaceDetails,
} from '@/controllers/mapsController';

// price levels: free, inexpensive, moderate, expensive, very expensive

export async function GET(request, { params }) {
  const { city } = await params;

  const priceHeader = request.headers.get('priceLevel');
  const activityTypeHeader = request.headers.get('activityType');
  const detailed = request.headers.get('detailed');

  let activity = 'Activities to do';
  let price = '';

  if (priceHeader) price = `with price ${priceHeader}`;
  if (activityTypeHeader) activity = `${activityTypeHeader}`;

  try {
    const result = await callSearchText(
      JSON.stringify({ textQuery: `${activity} in ${city} ${price}` })
    );

    const places = result?.places || [];

    if (detailed === 'true') {
      const detailedPlaces = await getMultiplePlaceDetails(places);

      return new Response(JSON.stringify({ places: detailedPlaces }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    return new Response(JSON.stringify({ places: places }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
