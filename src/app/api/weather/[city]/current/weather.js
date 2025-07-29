/**
 * src/app/api/weather/[city]/current/weather.js
 * 
 * Function for getting the current weather
 */
import axios from 'axios';

/**
 * Request for the current weather
 * @param {string} city The city to get the forecast for
 * @returns {import('axios').AxiosResponse} The response
 */
export async function getCurrentWeather (city) {
  // Request config
  let config = {
      method: 'get',
      maxBodyLength: Infinity,
      url: 'http://api.weatherapi.com/v1/current.json?key=' + 
          process.env.WEATHER_API + 
          '&aqi=yes&alerts=yes&q=' + city,
  };

  return await axios.request(config);   
}
