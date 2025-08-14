import {
  callSearchText,
  callSearchTextAll,
  getMultiplePlaceDetails,
} from '@/controllers/mapsController';

const safeDecode = (s = '') => {
  try {
    let prev = String(s),
      cur = decodeURIComponent(prev);
    while (cur !== prev) {
      prev = cur;
      cur = decodeURIComponent(prev);
    }
    return cur;
  } catch {
    return String(s);
  }
};

const toPriceEnum = (lvl) => {
  switch ((lvl || '').toLowerCase()) {
    case 'free':
      return 'PRICE_LEVEL_FREE';
    case 'inexpensive':
      return 'PRICE_LEVEL_INEXPENSIVE';
    case 'moderate':
      return 'PRICE_LEVEL_MODERATE';
    case 'expensive':
      return 'PRICE_LEVEL_EXPENSIVE';
    case 'very expensive':
      return 'PRICE_LEVEL_VERY_EXPENSIVE';
    default:
      return null;
  }
};

export async function GET(request, ctx) {
  const rawParams =
    typeof ctx?.params?.then === 'function'
      ? await ctx.params
      : ctx?.params || {};
  const city = safeDecode(rawParams.city || '').trim();

  // ---------- PHOTO BRANCH ----------
  const { searchParams } = new URL(request.url);
  const photoNameParam = searchParams.get('name') || searchParams.get('photo');
  const maxHeightPx = searchParams.get('maxHeightPx') || '800';

  if (photoNameParam) {
    const name = decodeURIComponent(photoNameParam);
    const apiKey =
      process.env.MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.NEXT_PUBLIC_MAPS_API_KEY;

    if (!apiKey) {
      return Response.json(
        { message: 'Maps API key not configured' },
        { status: 500 }
      );
    }

    const url = `https://places.googleapis.com/v1/${name}/media?maxHeightPx=${maxHeightPx}`;
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'X-Goog-Api-Key': apiKey, Accept: 'image/*' },
      cache: 'no-store',
    });

    const ctype = res.headers.get('content-type') || '';
    if (!res.ok || !ctype.startsWith('image/')) {
      const text = await res.text().catch(() => '');
      return new Response(text || 'Photo fetch failed', {
        status: res.ok ? 502 : res.status,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }

    const buf = await res.arrayBuffer();
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': ctype,
        'Cache-Control': 'public, max-age=86400, immutable',
        'Content-Length': String(buf.byteLength),
      },
    });
  }
  // ---------- END PHOTO BRANCH ----------

  const priceHeader = request.headers.get('priceLevel') || '';
  const activityTypeHeader = (
    request.headers.get('activityType') || 'restaurants'
  ).toLowerCase();
  const detailed = request.headers.get('detailed') === 'true';

  try {
    if (!city) return Response.json({ places: [] }, { status: 200 });

    // kind of query
    const isPlacesQuery =
      activityTypeHeader === 'places' ||
      activityTypeHeader === 'things to do' ||
      activityTypeHeader === 'tourist attractions' ||
      activityTypeHeader === 'attractions' ||
      activityTypeHeader === 'points of interest';

    const isRestaurants =
      activityTypeHeader === 'restaurants' || activityTypeHeader === 'food';
    const isHotels =
      activityTypeHeader === 'hotels' || activityTypeHeader === 'lodging';

    // Build the text query
    const textQuery = isPlacesQuery
      ? `things to do in ${city}`
      : `${activityTypeHeader} in ${city}`;

    const levels = priceHeader
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const priceEnums = levels.map(toPriceEnum).filter(Boolean);

    const basePayload = {
      textQuery,
      pageSize: 20,
      ...(priceEnums.length ? { priceLevels: priceEnums } : {}),
    };

    // paginate for restaurants & hotels
    const shouldPaginate = isPlacesQuery || isRestaurants || isHotels;

    const result = shouldPaginate
      ? await callSearchTextAll(basePayload, { maxPages: 8, delayMs: 200 })
      : await callSearchText(basePayload);

    // Normalize + light de-dupe
    const rawPlaces = Array.isArray(result?.places) ? result.places : [];
    const byKey = new Map();
    for (const p of rawPlaces) {
      const key =
        p.placeId ||
        p.id ||
        `${p.displayName?.text || p.name || ''}|${p.formattedAddress || p.vicinity || ''}`;
      if (!byKey.has(key)) byKey.set(key, p);
    }
    const places = Array.from(byKey.values());

    if (detailed && places.length) {
      const detailedPlaces = await getMultiplePlaceDetails(places);
      return Response.json({ places: detailedPlaces }, { status: 200 });
    }

    return new Response(JSON.stringify({ places }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    });
  } catch (err) {
    return Response.json(
      { message: String(err?.message || err) },
      { status: 500 }
    );
  }
}
