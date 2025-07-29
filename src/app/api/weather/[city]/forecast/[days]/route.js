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
  let config = {
    method: 'get',
    maxBodyLength: Infinity,
    url:
      'http://api.weatherapi.com/v1/forecast.json?key=' +
      process.env.WEATHER_API +
      '&days=' +
      days +
      '&aqi=yes&alerts=yes&q=' +
      city,
  };
  try {
    // Make the request and return the response data
    const { data } = await axios.request(config);
    return Response.json(data);
  } catch (error) {
    // If errored, return the error object and its status code
    return Response.json(error, { status: error.status });
  }
}
