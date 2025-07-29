import { getPlaceDetails } from '@/lib/google-places';
import { connectDB } from '@/lib/mongoose';
import GoogleMapsPlace from '@/models/GoogleMapsPlace';

export async function GET(request, { params }) {
  const { placeId } = await params;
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
    // console.log("Place uncached: " + placeId);
  } else {
    result = cacheResult.place;
    // console.log("Cache hit: " + placeId);
  }

  return new Response(JSON.stringify({ place: result }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}
