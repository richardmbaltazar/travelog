import 'dotenv/config';
import axios from 'axios';

const config = {
  method: 'get',
  maxBodyLength: Infinity,
  url: '',
};

export async function getCurrentWeather(city) {
  config.url =
    'http://api.weatherapi.com/v1/current.json?key=' +
    process.env.WEATHER_API +
    '&aqi=yes&alerts=yes&q=' +
    city;

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    throw new Error(`Error: Failed to retrieve weather data for ${city}`);
  }
}

export async function getWeatherForecast(city, days) {
  days = parseInt(days);

  if (isNaN(days) || 1 > days || 14 < days) {
    throw new Error(
      `Days input was ${days} but must be integer between 1 and 14!`
    );
  }

  config.url =
    'http://api.weatherapi.com/v1/forecast.json?key=' +
    process.env.WEATHER_API +
    '&days=' +
    days +
    '&aqi=yes&alerts=yes&q=' +
    city;

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (e) {
    throw new Error(e);
  }
}
