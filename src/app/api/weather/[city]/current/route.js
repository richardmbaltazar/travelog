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

export async function GET(
  request,
  { params }
) {
  // Get the location to get the weather
  const { city } = await params

  // Request config
  let config = {
      method: 'get',
      maxBodyLength: Infinity,
      url: 'http://api.weatherapi.com/v1/current.json?key=' + 
          process.env.WEATHER_API + 
          '&aqi=yes&alerts=yes&q=' + city,
  };

  // Try/catch for good error handling
  try {
    // Make the request and return the response data
    const { data } = await axios.request(config)
    return Response.json(data)
  } catch (error) {
    // If errored, return the error object and its status code
    return Response.json(error, { status: error.status })
  }
}
