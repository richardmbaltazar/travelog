/**
 * src/app/api/weather/[city]/current/[days]/route.js
 *
 * The next.js route for getting current weather
 * route: /api/weather/[city]/current
 * params:
 * - city: the name/zipcode of the city to get the current weather
 */

// Importing modules
import 'dotenv/config';
import axios from 'axios';
import { getCurrentWeather } from '@/controllers/weather';

export async function GET(request, { params }) {
  // Get the location to get the weather
  const { city } = await params;

  // Request
  try {
    const reply = await getCurrentWeather(city);
    return Response.json(reply);
  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: error.status || 500 }
    );
  }
}
