/**
 * src/app/api/weather/[city]/forecast/[days]/route.js
 *
 * The next.js route for getting forecast weather
 * route: /api/weather/[city]/forecast/[days]
 * params:
 * - city: the name/zipcode of the city to get the forecast weather
 * - days: the number of days from today to get the forecast, must be between
 * 1 and 14 inclusive
 */

import { getWeatherForecast } from '@/controllers/weatherController';

export async function GET(request, { params }) {
  // Define all the inputs
  let { city, days } = await params;

  const data = await getWeatherForecast(city, days);

  if (!data) {
    return new Response(
      JSON.stringify({
        error: `Failed to retrieve weather data for ${city}, ${days}`,
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  return new Response(JSON.stringify(data), {
    status: 500,
    headers: { 'Content-Type': 'application/json' },
  }); // comment for pushing changes
}
