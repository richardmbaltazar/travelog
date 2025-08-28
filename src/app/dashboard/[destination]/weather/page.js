'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudFog,
  Sun,
  Wind,
  Droplets,
  Eye,
  Thermometer,
  X,
  MapPin,
  Calendar,
} from 'lucide-react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  getCurrentWeatherWithCache,
  getForecastWeatherWithCache,
} from '@/lib/cityDataCache';

const WeatherApp = () => {
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { destination } = useParams();
  const searchParams = useSearchParams();
  const tripId = searchParams.get('tripId') || '';

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  // decode the destination name for display purposes
  const decodedDestination = useMemo(
    () =>
      decodeURIComponent(
        Array.isArray(destination) ? destination[0] : destination || ''
      ),
    [destination]
  );

  // build back href preserving tripId
  const backHref = useMemo(() => {
    const base = `/dashboard/${encodeURIComponent(decodedDestination)}`;
    return tripId ? `${base}?tripId=${encodeURIComponent(tripId)}` : base;
  }, [decodedDestination, tripId]);

  useEffect(() => {
    const fetchWeather = async () => {
      const dest = Array.isArray(destination) ? destination[0] : destination;
      if (!dest) return;

      setLoading(true);
      setError('');

      try {
        // current weather (accept body even if HTTP 500)
        const weatherData = await getCurrentWeatherWithCache(dest);

        // normalize a couple fields (without changing your render structure)
        const normalizedCurrent = {
          ...weatherData.current,
          visibility_miles: weatherData.current?.vis_miles ?? null,
          // lower-cased condition for icon matching
          conditionText: String(
            weatherData.current?.condition?.text || ''
          ).toLowerCase(),
        };

        setCurrentWeather(normalizedCurrent);

        // forecast (accept body even if HTTP 500)
        const forecastData = await getForecastWeatherWithCache(dest, 7);
        const days = Array.isArray(forecastData?.forecast?.forecastday)
          ? forecastData.forecast.forecastday.slice(0, 7)
          : [];
        setForecast(days);

        setLoading(false);
      } catch (err) {
        setError(err?.message || 'Failed to fetch weather');
        setLoading(false);
      }
    };

    fetchWeather();
  }, [destination]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-500">{error}</p>;

  /**
   * Return the right icon based on either:
   *  - a descriptive text (e.g., "Fog", "Light rain", "Partly Cloudy")
   *  - OR the controller’s icon hint string ('sunny'|'partly-cloudy'|'cloudy'|'rain'|'snow')
   */
  const getWeatherIcon = (textOrHint = '', size = 'w-6 h-6') => {
    const s = String(textOrHint).toLowerCase().trim();
    const cls = size;

    // 1) Respect the controller's canonical hints first
    if (s === 'snow') return <CloudSnow className={`${cls} text-blue-300`} />;
    if (s === 'rain') return <CloudRain className={`${cls} text-blue-600`} />;
    if (s === 'cloudy' || s === 'partly-cloudy')
      return <Cloud className={`${cls} text-gray-500`} />;
    if (s === 'sunny') return <Sun className={`${cls} text-amber-500`} />;

    // 2) Fall back to keyword detection from descriptive texts
    if (/(snow|blizzard|flurries|sleet)/i.test(s)) {
      return <CloudSnow className={`${cls} text-blue-300`} />;
    }
    if (/(rain|drizzle|shower|thunder|storm)/i.test(s)) {
      return <CloudRain className={`${cls} text-blue-600`} />;
    }
    if (/(fog|mist|haze|smoke)/i.test(s)) {
      return <CloudFog className={`${cls} text-gray-400`} />;
    }
    if (/(overcast|cloud)/i.test(s)) {
      return <Cloud className={`${cls} text-gray-500`} />;
    }
    if (/(sunny|clear)/i.test(s)) {
      return <Sun className={`${cls} text-amber-500`} />;
    }

    // 3) Unknown → neutral cloud (safer than "sunny")
    return <Cloud className={`${cls} text-gray-500`} />;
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto bg-white">
      <div className="relative w-full max-w-[500px] md:max-w-[600px] lg:max-w-[700px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Close Link (preserves tripId) */}
        <Link
          href={backHref}
          className="absolute top-1 right-2 z-10 p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-all duration-200"
          aria-label="Close"
        >
          <X className="w-4 h-4 text-gray-600" />
        </Link>

        {/* Header Section */}
        <div className="p-6 bg-blue-50">
          <div className="flex items-start justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <MapPin className="w-4 h-4 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-900">
                  {decodedDestination}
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
              {getWeatherIcon(currentWeather?.conditionText, 'w-12 h-12')}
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
                {currentWeather?.visibility_miles ?? '-'} mi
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
                {currentWeather?.uv ?? 0}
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
            {forecast.slice(0, 7).map((day, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-3 px-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition-all duration-200"
              >
                <div className="flex items-center space-x-4 flex-1">
                  {getWeatherIcon(
                    day?.day?.condition?.text || day?.day?.condition?.icon,
                    'w-6 h-6'
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900 min-w-[70px]">
                        {formatDate(day.date)}
                      </span>
                      <span className="text-xs text-gray-600">
                        {day?.day?.condition?.text}
                      </span>
                    </div>
                    {Number(day?.day?.chance_of_rain || 0) > 30 && (
                      <div className="flex items-center mt-1">
                        <Droplets className="w-3 h-3" />
                        <Droplets className="w-3 h-3" />
                        <span className="text-xs text-blue-600 font-medium">
                          {day.day.chance_of_rain}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  <span className="text-sm font-semibold text-gray-900">
                    {Math.round(day?.day?.maxtemp_f || 0)}°
                  </span>
                  <span className="text-sm text-gray-500">
                    {Math.round(day?.day?.mintemp_f || 0)}°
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
