// src/app/api/maps/place/[placeId]/route.js
import { NextResponse } from "next/server";
import { getCachedPlaceDetails } from "@/controllers/mapsController";

const isValidPlaceId = (s) =>
  typeof s === "string" && /^[A-Za-z0-9_-]{10,}$/.test(s) && !/[|\s]/.test(s);
export async function GET(_req, context) {
  // ✅ await the whole params object first
  const { placeId } = await context.params;

  if (!placeId || !isValidPlaceId(placeId)) {
    return NextResponse.json({ message: "Invalid placeId" }, { status: 422 });
  }

  try {
    const place = await getCachedPlaceDetails(placeId);
    return NextResponse.json({ place }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { message: err?.message || "Server error" },
      { status: err?.status || 500 },
    );
  }
}
