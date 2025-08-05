/**
 * src/controllers/weather.js
 *
 * This file contains the logic for fetching current weather data
 * based on the city name or zipcode provided.
 *
 * It uses the WeatherAPI to retrieve current weather information
 * and handles errors gracefully.
 */

import 'dotenv/config';
import axios from 'axios';

/**
 * Fetches current weather data for a given city.
 * @param {string} city - The name or zipcode of the city to get the current
 * weather.
 * @returns {Promise<Object>} - The current weather data or an error object.
 */
export async function getCurrentWeather(city) {
  // Request configuration
  const config = {
    method: 'get',
    maxBodyLength: Infinity,
    url:
      'http://api.weatherapi.com/v1/current.json?key=' +
      process.env.WEATHER_API +
      '&aqi=yes&alerts=yes&q=' +
      city,
  };

  // Make the request and return the response data
  const { data } = await axios.request(config);
  return data;
}

/**
 * Fetches current weather data for a given city.
 * @param {number} days - The number of days from today to get the forecast,
 * must be between 1 and 14 inclusive.
 * @param {string} city - The name or zipcode of the city to get the current
 * weather.
 * @returns {Promise<Object>} - The current weather data or an error object.
 */
export async function getFutureWeather(days, city) {
  // Request configuration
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

  // Try/catch for error handling
  try {
    // Make the request and return the response data
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    // If errored, return the error object and its status code
    return { error: error.message, status: error.response?.status || 500 };
  }
}

// Export the function for use in other parts of the application
const weatherController = { getCurrentWeather, getFutureWeather };
export default weatherController;
