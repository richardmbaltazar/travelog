'use client';

import React, { useEffect, useState } from 'react';
import {
  Cloud,
  CloudRain,
  Sun,
  CloudSnow,
  Wind,
  Droplets,
  Eye,
  Thermometer,
  X,
  MapPin,
  Calendar,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

const WeatherApp = ({ city = 'California', onClose }) => {
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { destination } = useParams();

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setTimeout(() => {
          setCurrentWeather({
            temp_f: 72,
            condition: { text: 'Partly Cloudy', icon: 'partly-cloudy' },
            feelslike_f: 75,
            wind_mph: 8,
            wind_dir: 'NW',
            humidity: 65,
            precip_in: 0.0,
            uv: 6,
            visibility_miles: 10,
          });

          setForecast([
            {
              date: '2025-08-06',
              day: {
                maxtemp_f: 75,
                mintemp_f: 62,
                condition: { text: 'Sunny', icon: 'sunny' },
                chance_of_rain: 10,
              },
            },
            {
              date: '2025-08-07',
              day: {
                maxtemp_f: 78,
                mintemp_f: 64,
                condition: { text: 'Partly Cloudy', icon: 'partly-cloudy' },
                chance_of_rain: 20,
              },
            },
            {
              date: '2025-08-08',
              day: {
                maxtemp_f: 73,
                mintemp_f: 59,
                condition: { text: 'Cloudy', icon: 'cloudy' },
                chance_of_rain: 45,
              },
            },
            {
              date: '2025-08-09',
              day: {
                maxtemp_f: 71,
                mintemp_f: 58,
                condition: { text: 'Light Rain', icon: 'rain' },
                chance_of_rain: 80,
              },
            },
            {
              date: '2025-08-10',
              day: {
                maxtemp_f: 69,
                mintemp_f: 56,
                condition: { text: 'Rain', icon: 'rain' },
                chance_of_rain: 90,
              },
            },
            {
              date: '2025-08-11',
              day: {
                maxtemp_f: 74,
                mintemp_f: 61,
                condition: { text: 'Partly Cloudy', icon: 'partly-cloudy' },
                chance_of_rain: 25,
              },
            },
            {
              date: '2025-08-12',
              day: {
                maxtemp_f: 77,
                mintemp_f: 63,
                condition: { text: 'Sunny', icon: 'sunny' },
                chance_of_rain: 5,
              },
            },
          ]);

          setLoading(false);
        }, 500);
      } catch (err) {
        console.error('Failed to fetch weather:', err);
        setLoading(false);
      }
    };

    fetchWeather();
  }, [city]);

  const getWeatherIcon = (condition, size = 'w-6 h-6') => {
    const iconClass = `${size}`;
    const iconColor = 'text-blue-600';

    switch (condition) {
      case 'sunny':
        return <Sun className={`${iconClass} text-amber-500`} />;
      case 'partly-cloudy':
        return <Cloud className={`${iconClass} ${iconColor}`} />;
      case 'cloudy':
        return <Cloud className={`${iconClass} text-gray-500`} />;
      case 'rain':
        return <CloudRain className={`${iconClass} ${iconColor}`} />;
      case 'snow':
        return <CloudSnow className={`${iconClass} text-blue-300`} />;
      default:
        return <Sun className={`${iconClass} text-amber-500`} />;
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-8 shadow-2xl border border-gray-100">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-10 w-10 border-3 border-blue-600 border-t-transparent"></div>
            <p className="text-gray-600 font-medium">Loading weather...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto bg-white">
      <div className="relative w-full max-w-[500px] md:max-w-[600px] lg:max-w-[700px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={() => router.push(`/dashboard/${destination}`)}
          className="absolute top-1 right-2 z-10 p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-all duration-200"
        >
          <X className="w-4 h-4 text-gray-600" />
        </button>

        {/* Header Section */}
        <div className="p-6 bg-blue-50">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <MapPin className="w-4 h-4 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-900">
                  {destination}
                </h2>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>
                  {new Date().toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-center">
              {getWeatherIcon(currentWeather?.condition?.icon, 'w-12 h-12')}
            </div>
          </div>

          {/* Temperature Display */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-2">
              <span className="text-5xl font-light text-gray-900">
                {Math.round(currentWeather?.temp_f || 0)}
              </span>
              <span className="text-2xl text-gray-600 ml-1">°F</span>
            </div>
            <p className="text-gray-700 font-medium">
              {currentWeather?.condition?.text}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Feels like {Math.round(currentWeather?.feelslike_f || 0)}°
            </p>
          </div>

          {/* Weather Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <div className="flex items-center space-x-2">
                <Wind className="w-4 h-4 text-blue-600" />
                <span className="text-xs text-gray-500 uppercase font-medium">
                  Wind
                </span>
              </div>
              <p className="text-sm font-semibold text-gray-900 mt-1">
                {currentWeather?.wind_mph} mph {currentWeather?.wind_dir}
              </p>
            </div>

            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <div className="flex items-center space-x-2">
                <Droplets className="w-4 h-4 text-blue-600" />
                <span className="text-xs text-gray-500 uppercase font-medium">
                  Humidity
                </span>
              </div>
              <p className="text-sm font-semibold text-gray-900 mt-1">
                {currentWeather?.humidity}%
              </p>
            </div>

            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-blue-600" />
                <span className="text-xs text-gray-500 uppercase font-medium">
                  Visibility
                </span>
              </div>
              <p className="text-sm font-semibold text-gray-900 mt-1">
                {currentWeather?.visibility_miles} mi
              </p>
            </div>

            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <div className="flex items-center space-x-2">
                <Thermometer className="w-4 h-4 text-blue-600" />
                <span className="text-xs text-gray-500 uppercase font-medium">
                  UV Index
                </span>
              </div>
              <p className="text-sm font-semibold text-gray-900 mt-1">
                {currentWeather?.uv || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Forecast Section */}
        <div className="p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
            7-Day Forecast
          </h3>
          <div className="space-y-3">
            {forecast.map((day, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-3 px-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-all duration-200"
              >
                <div className="flex items-center space-x-4 flex-1">
                  {getWeatherIcon(day.day.condition.icon, 'w-6 h-6')}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 min-w-[70px]">
                        {formatDate(day.date)}
                      </span>
                      <span className="text-xs text-gray-600">
                        {day.day.condition.text}
                      </span>
                    </div>
                    {day.day.chance_of_rain > 30 && (
                      <div className="flex items-center mt-1">
                        <Droplets className="w-3 h-3 text-blue-500 mr-1" />
                        <span className="text-xs text-blue-600 font-medium">
                          {day.day.chance_of_rain}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  <span className="text-sm font-semibold text-gray-900">
                    {Math.round(day.day.maxtemp_f)}°
                  </span>
                  <span className="text-sm text-gray-500">
                    {Math.round(day.day.mintemp_f)}°
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeatherApp;
