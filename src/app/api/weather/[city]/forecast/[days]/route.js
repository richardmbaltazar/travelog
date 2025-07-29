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
import { getForecastWeather } from './forecastWeather';

export async function GET(
  request,
  { params }
) {
  // Define all the inputs
  let { city, days } = await params
  days = parseInt(days)

  // Make sure input is valid
  if ( isNaN(days) || 1 > days || 14 < days ) {
      return Response.json({
          message: 'days input must be an integer between 1 and 14',
      }, {
        status: 400
      });
  }

  
  try {
    // Make the request and return the response data
    const { data } = await getForecastWeather(city, days)
    return Response.json(data)
  } catch ( error ) {
    // If errored, return the error object and its status code
    return Response.json(error, { status: error.status })
  }
}
