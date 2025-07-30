'use client';

import React, { useEffect, useState } from 'react';
import { Montserrat } from 'next/font/google';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '600'],
});

const WeatherCard = ({ city = 'California', onClose }) => {
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [date, setDate] = useState('');

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const currentRes = await fetch(`/api/weather/${city}/current`);
        const forecastRes = await fetch(`/api/weather/${city}/forecast/14`);

        const currentData = await currentRes.json();
        const forecastData = await forecastRes.json();

        setCurrentWeather(currentData?.current);
        setForecast(forecastData?.forecast?.forecastday || []);

        const today = new Date();
        const options = {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        };
        setDate(today.toLocaleDateString(undefined, options));
      } catch (err) {
        console.error('Failed to fetch weather:', err);
      }
    };

    fetchWeather();
  }, [city]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
      <div
        className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
      bg-[url('/logo-blurredpng')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}
      >
        <div className="text-center mb-4">
          <p className="text-sm text-black-600">{date}</p>
          <h2 className="text-2xl font-semibold">{city}</h2>

          {/* Temperature */}
          <h1 className="text-6xl font-bold leading-tight">
            {currentWeather?.temp_f ?? '--'}°
          </h1>
          <p className="text-lg mb-2">
            {currentWeather?.condition?.text ?? '--'}
          </p>

          {/* Extra Weather Details */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-left px-6 mt-2">
            <p>
              <span className="font-semibold">Feels Like:</span>{' '}
              {currentWeather?.feelslike_f ?? '--'}°F
            </p>
            <p>
              <span className="font-semibold">Heat Index:</span>{' '}
              {currentWeather?.heatindex_f ?? '--'}°F
            </p>
            <p>
              <span className="font-semibold">Wind:</span>{' '}
              {currentWeather?.wind_mph ?? '--'} mph {currentWeather?.wind_dir}
            </p>
            <p>
              <span className="font-semibold">Humidity:</span>{' '}
              {currentWeather?.humidity ?? '--'}%
            </p>
            <p>
              <span className="font-semibold">Precipitation:</span>{' '}
              {currentWeather?.precip_in ?? '--'} in
            </p>
          </div>
        </div>

        {/* Forecast */}
        <div className="bg-blue-400 text-white rounded-lg px-4 py-2 max-h-[140px] overflow-y-auto mt-4">
          <h3 className="font-semibold mb-1">14-Day Forecast</h3>
          {forecast.map((day, index) => (
            <div
              key={index}
              className="flex justify-between text-sm border-b border-blue-300 last:border-none py-1"
            >
              <span>
                {new Date(day.date).toLocaleDateString(undefined, {
                  weekday: 'long',
                })}
              </span>
              <span>{Math.round(day.day.avgtemp_f)}°</span>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          className="absolute bottom-[-25] right-2 text-md text-black hover:text-black"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default WeatherCard;
