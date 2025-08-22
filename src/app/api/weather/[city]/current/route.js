/**
 * src/app/api/weather/[city]/current/[days]/route.js
 *
 * The next.js route for getting current weather
 * route: /api/weather/[city]/current
 * params:
 * - city: the name/zipcode of the city to get the current weather
 */

import { getCurrentWeather } from "@/controllers/weatherController";

export async function GET(request, { params }) {
  // Get the location to get the weather
  const { city } = await params;

  const data = await getCurrentWeather(city);

  if (!data) {
    return new Response(
      JSON.stringify({ error: "Failed to retrieve weather!" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
}
