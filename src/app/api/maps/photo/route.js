import { NextResponse } from "next/server";

const PLACES_BASE = "https://places.googleapis.com/v1";
const API_KEY = process.env.MAPS_API_KEY;

export async function GET(request) {
  try {
    if (!API_KEY) {
      return NextResponse.json(
        { message: "Missing MAPS_API_KEY" },
        { status: 500 },
      );
    }

    const { searchParams } = new URL(request.url);
    const nameParam = searchParams.get("name");
    const maxHeightPx = searchParams.get("maxHeightPx") || "800";

    if (!nameParam) {
      return NextResponse.json(
        { message: "Missing name param" },
        { status: 400 },
      );
    }

    // name is a Places photo resource like: places/{placeId}/photos/{photoId}
    const mediaUrl =
      `${PLACES_BASE}/${encodeURI(nameParam)}/media?` +
      new URLSearchParams({
        key: API_KEY,
        maxHeightPx: String(maxHeightPx),
      }).toString();

    const googleRes = await fetch(mediaUrl);

    if (!googleRes.ok) {
      const body = await googleRes.text().catch(() => "");
      return NextResponse.json(
        {
          message: "Places media fetch failed",
          status: googleRes.status,
          upstream: body,
        },
        { status: 502 },
      );
    }

    const contentType = googleRes.headers.get("content-type") || "image/jpeg";
    const buf = await googleRes.arrayBuffer();
    return new NextResponse(buf, { headers: { "content-type": contentType } });
  } catch (e) {
    return NextResponse.json(
      { message: e?.message || "Server error" },
      { status: 500 },
    );
  }
}
