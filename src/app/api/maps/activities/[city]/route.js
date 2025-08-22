// src/app/api/maps/activities/[city]/route.js
/**
 * @openapi
 * /api/maps/activities/{city}:
 *   get:
 *     summary: Search activities in a city
 *     parameters:
 *       - in: path
 *         name: city
 *         required: true
 *         schema: { type: string }
 *       - in: header
 *         name: authorization
 *         required: true
 *         schema: { type: string }
 *         description: Firebase auth token (raw, no "Bearer " prefix)
 *       - in: header
 *         name: priceLevel
 *         schema: { type: string, example: "PRICE_LEVEL_EXPENSIVE,PRICE_LEVEL_MODERATE" }
 *       - in: header
 *         name: activityType
 *         schema: { type: string, example: "restaurant" }
 *     responses:
 *       200: { description: Places + optional details }
 *       4XX: { description: Upstream/validation error }
 *       5XX: { description: Server error }
 */
// app/api/maps/activities/[city]/route.js
import { NextResponse } from "next/server";
import { callSearchText } from "@/controllers/mapsController";

export async function GET(req, context) {
  // ✅ await the whole params object first
  const { city: rawCity } = await context.params;

  const city = decodeURIComponent(rawCity || "");
  const activityType = req.headers.get("activityType") || "things to do";
  const authHeader = req.headers.get("authorization") || "";
  const url = new URL(req.url);
  const isNext = url.searchParams.get("page") === "next";

  try {
    const data = await callSearchText(
      authHeader,
      { textQuery: `${city} ${activityType}` },
      { nextPage: isNext, city, activity: activityType },
    );

    const next = data?.nextPageToken ?? "None";
    const hasMore = Boolean(next && next !== "None");

    return NextResponse.json({
      places: Array.isArray(data?.places) ? data.places : [],
      nextPageToken: next,
      hasMore,
    });
  } catch (e) {
    const message = e?.message || "Activities request failed";
    const status = e?.status || 500;
    return NextResponse.json({ message }, { status });
  }
}
