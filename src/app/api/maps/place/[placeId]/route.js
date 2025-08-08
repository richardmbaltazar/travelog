import { getCachedPlaceDetails } from '@/controllers/mapsController';

export async function GET(request, { params }) {
  const { placeId } = await params;

  const result = await getCachedPlaceDetails(placeId);

  return new Response(JSON.stringify({ place: result }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}
