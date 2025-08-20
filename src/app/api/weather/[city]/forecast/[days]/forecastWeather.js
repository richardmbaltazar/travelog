/**
 * src/app/api/weather/[city]/forecast/[days]/weather.js
 *
 * Function for getting the forecast weather
 */
import axios from 'axios';

/**
 * Request for the forecast weather
 * @param {string} city The city to get the forecast for
 * @param {number} days How many days of forecast is needed
 * @returns {import('axios').AxiosResponse} The response
 */
export async function getForecastWeather(city, days) {
  // Request config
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

  return await axios.request(config);
}
