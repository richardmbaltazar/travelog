/**
 * src/app/api/weather/[city]/current//route.js
 * 
 * The next.js route for getting current weather
 * route: /api/weather/[city]/current
 * params:
 * - city: the name/zipcode of the city to get the current weather
 */

// Importing modules
import 'dotenv/config';
import { getCurrentWeather } from './weather';

export async function GET(
  request,
  { params }
) {
  // Get the location to get the weather
  const { city } = await params
  try {
    const { data } = await getCurrentWeather(city);
    return Response.json(data)
  } catch (error) {
    return Response.json(error, { status: error.status })
  }
  
}
