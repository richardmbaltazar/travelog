import "dotenv/config";
import axios from "axios";

const config = {
  method: "get",
  maxBodyLength: Infinity,
  url: "",
};

export async function getCurrentWeather(city) {
  config.url =
    "http://api.weatherapi.com/v1/current.json?key=" +
    process.env.WEATHER_API +
    "&aqi=yes&alerts=yes&q=" +
    city;

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    throw new Error(`Error: Failed to retrieve weather data for ${city}`);
  }
}

// pricing on weather api means we have to use open-meteo
export async function getWeatherForecast(city, days) {
  const nDays = Math.max(1, Math.min(parseInt(days, 10) || 7, 14));

  try {
    // geocode
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city,
    )}&count=1`;
    const geo = (await axios.get(geoUrl)).data;
    if (!geo?.results?.length) throw new Error(`City not found: ${city}`);

    const { latitude, longitude, timezone } = geo.results[0];

    // daily forecast
    const fcUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_mean,weathercode` +
      `&forecast_days=${nDays}&timezone=${encodeURIComponent(timezone)}`;
    const daily = (await axios.get(fcUrl)).data;

    const toF = (c) => Math.round((c * 9) / 5 + 32);

    const codeToText = (code) => {
      const m = {
        0: "Sunny",
        1: "Mainly Clear",
        2: "Partly Cloudy",
        3: "Cloudy",
        45: "Fog",
        48: "Fog",
        51: "Drizzle",
        53: "Drizzle",
        55: "Drizzle",
        56: "Freezing Drizzle",
        57: "Freezing Drizzle",
        61: "Rain",
        63: "Rain",
        65: "Heavy Rain",
        66: "Freezing Rain",
        67: "Freezing Rain",
        71: "Snow",
        73: "Snow",
        75: "Heavy Snow",
        77: "Snow Grains",
        80: "Rain Showers",
        81: "Rain Showers",
        82: "Heavy Showers",
        85: "Snow Showers",
        86: "Snow Showers",
        95: "Thunderstorm",
        96: "Thunderstorm",
        99: "Thunderstorm",
      };
      return m[code] || "Partly Cloudy";
    };

    // map to your icon set
    const codeToIcon = (code) => {
      if (code === 0) return "sunny";
      if (code === 1 || code === 2) return "partly-cloudy";
      if (code === 3 || code === 45 || code === 48) return "cloudy";
      if (
        (code >= 51 && code <= 57) || // drizzle / freezing drizzle
        (code >= 61 && code <= 67) || // rain / freezing rain
        (code >= 80 && code <= 82) || // rain showers
        code === 95 ||
        code === 96 ||
        code === 99 // thunderstorms -> treat as rain
      ) {
        return "rain";
      }
      if (
        (code >= 71 && code <= 77) || // snow
        code === 85 ||
        code === 86 // snow showers
      ) {
        return "snow";
      }
      return "partly-cloudy";
    };

    const forecastday = daily.daily.time.map((date, i) => {
      const wcode = daily.daily.weathercode[i];
      return {
        date,
        day: {
          maxtemp_f: toF(daily.daily.temperature_2m_max[i]),
          mintemp_f: toF(daily.daily.temperature_2m_min[i]),
          chance_of_rain: daily.daily.precipitation_probability_mean?.[i] ?? 0,
          condition: {
            text: codeToText(wcode),
            icon: codeToIcon(wcode),
          },
        },
      };
    });

    return { forecast: { forecastday } };
  } catch (e) {
    throw new Error(
      `Failed to retrieve weather forecast for ${city} (${nDays}d): ${e.message || e}`,
    );
  }
}
