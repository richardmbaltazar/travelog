import fetch from 'node-fetch';
const GOOGLE_MAPS_API_KEY = process.env.MAPS_API_KEY;

export async function GET(request, { params }) {
  // const { imageId } = await params;
  const decodedPath = decodeURIComponent((await params).imgId);
  const imgHeight = request.headers.get('height') || '250';
  // const decodedURL = decodeURIComponent(imageId);

  const reqURL = `https://places.googleapis.com/v1/${decodedPath}/media?maxHeightPx=${imgHeight}`;
  const response = await fetch(reqURL, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
      Accept: 'image/*',
    },
    cache: 'no-store',
  });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.startsWith('image/')) {
    const resText = await response.text().catch(() => 'Photo fetch failed');
    return new Response(resText, {
      status: response.status,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
  const buffer = await response.arrayBuffer();
  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400, immutable',
      'Content-Length': String(buffer.byteLength),
    },
  });
}
