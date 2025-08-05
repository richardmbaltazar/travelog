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

// Importing modules
import 'dotenv/config';
import axios from 'axios';
import { getFutureWeather } from '@/controllers/weather';

export async function GET(request, { params }) {
  // Define all the inputs
  let { city, days } = await params;
  days = parseInt(days);

  // Make sure input is valid
  if (isNaN(days) || 1 > days || 14 < days) {
    return Response.json(
      {
        message: 'days input must be an integer between 1 and 14',
      },
      {
        status: 400,
      }
    );
  }

  // Make the request and respond with data
  try {
    const reply = await getFutureWeather(days, city);
    return Response.json(reply);
  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: error.status || 500 }
    );
  }
}
