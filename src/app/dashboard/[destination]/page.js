'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import {
  ArrowLeft,
  MapPin,
  Sun,
  Cloud,
  CloudRain,
  CloudSnow,
  Wind,
  Calendar,
  Utensils,
  Camera,
  Map,
  Building2,
  Languages,
  Star,
  User,
  BookOpen,
  Menu,
  Car,
  FileText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// cached dashboard fetch
import { getDashboardWithCache } from '@/lib/cityDataCache';

/* ---------- added constants ---------- */
const pastel = {
  orange: 'bg-gradient-to-r from-[#FFB26B] to-[#FF8A5B]',
  blue: 'bg-gradient-to-r from-[#6EC5F8] to-[#3CA1DA]',
  green: 'bg-gradient-to-r from-[#A8E6CF] to-[#56C596]',
  purple: 'bg-gradient-to-r from-[#BC8CF2] to-[#A073E8]',
};

const brandBlue = '#3CA1DA';
/* ------------------------------------ */

export default function DashboardPage() {
  const router = useRouter();
  const { destination } = useParams();
  const [user, authLoading] = useAuthState(auth);

  // simple loader-aware nav helper (added)
  const navigateWithLoader = (href) => {
    try {
      // (optional) show a tiny loader badge
      const id = 'global-loading';
      if (!document.getElementById(id)) {
        const el = document.createElement('div');
        el.id = id;
        el.style.position = 'fixed';
        el.style.top = '12px';
        el.style.right = '12px';
        el.style.padding = '6px 10px';
        el.style.background = '#fff';
        el.style.border = '1px solid #e5e7eb';
        el.style.borderRadius = '9999px';
        el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
        el.style.font = '12px system-ui, sans-serif';
        el.style.zIndex = '9999';
        el.textContent = 'Loading…';
        document.body.appendChild(el);
      }
    } catch {}
    router.push(href);
  };

  // Canonical decoded city (for display / fetching)
  const decodedCity = useMemo(
    () => decodeURIComponent(String(destination || '')).trim(),
    [destination]
  );

  // Canonical slug (for URLs only)
  const citySlug = useMemo(
    () => encodeURIComponent(decodedCity),
    [decodedCity]
  );

  // sheet/menu state
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  // city & weather
  const [cityData, setCityData] = useState(null);
  const [cityLoading, setCityLoading] = useState(true);
  const [cityError, setCityError] = useState(null);

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(null);

  // remote fallback
  const REMOTE_FALLBACK =
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/512px-No_image_available.svg.png';

  useEffect(() => {
    if (!authLoading && !user) router.push('/');
  }, [user, authLoading, router]);

  // USE CACHED DASHBOARD DATA
  useEffect(() => {
    let abort = false;
    async function loadCity() {
      if (!decodedCity) return;
      setCityLoading(true);
      setCityError(null);
      try {
        const data = await getDashboardWithCache(decodedCity);
        if (!abort) setCityData(data);
      } catch (e) {
        if (!abort) setCityError(e.message || 'Failed to load city data');
      } finally {
        if (!abort) setCityLoading(false);
      }
    }
    loadCity();
    return () => {
      abort = true;
    };
  }, [decodedCity]);

  // fetch current weather (keep separate)
  useEffect(() => {
    let abort = false;
    async function loadWeather() {
      if (!decodedCity) return;
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const res = await fetch(
          `/api/weather/${encodeURIComponent(decodedCity)}/current`,
          { cache: 'no-store' }
        );
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          console.error('Weather error:', res.status, j);
          throw new Error(j?.error || `Weather request failed (${res.status})`);
        }
        const raw = await res.json();
        const normalized = {
          tempF:
            raw.tempF ??
            raw.temperatureF ??
            raw.temperature_f ??
            raw.current?.temp_f ??
            null,
          tempC:
            raw.tempC ??
            raw.temperatureC ??
            raw.temperature_c ??
            raw.current?.temp_c ??
            null,
          description:
            raw.description ??
            raw.condition ??
            raw.current?.condition?.text ??
            null,
          condition:
            raw.condition ??
            raw.current?.condition?.text ??
            raw.weather ??
            null,
        };
        if (!abort) setWeather(normalized);
      } catch (e) {
        if (!abort) setWeatherError(e.message || 'Failed to load weather');
      } finally {
        if (!abort) setWeatherLoading(false);
      }
    }
    loadWeather();
    return () => {
      abort = true;
    };
  }, [decodedCity]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const WeatherIcon = () => {
    const label = (
      weather?.condition ||
      weather?.description ||
      ''
    ).toLowerCase();
    if (label.includes('rain') || label.includes('drizzle'))
      return <CloudRain className="w-8 h-8" />;
    if (label.includes('snow')) return <CloudSnow className="w-8 h-8" />;
    if (label.includes('wind')) return <Wind className="w-8 h-8" />;
    if (label.includes('cloud')) return <Cloud className="w-8 h-8" />;
    return <Sun className="w-8 h-8" />;
  };

  const quickActions = [
    {
      title: 'Things to Know',
      icon: BookOpen,
      colors: pastel.orange,
      size: 'col-span-1 row-span-2',
      route: `/dashboard/${citySlug}/prep`,
    },
    {
      title: 'Places to Visit',
      icon: Camera,
      colors: pastel.blue,
      size: 'col-span-1 row-span-3',
      route: `/dashboard/${citySlug}/explore/places-to-visit`,
    },
    {
      title: 'Food & Dining',
      icon: Utensils,
      colors: pastel.green,
      size: 'col-span-1 row-span-3',
      route: `/dashboard/${citySlug}/explore/food`,
    },
    {
      title: 'Transportation',
      icon: Map,
      colors: pastel.purple,
      size: 'col-span-1 row-span-2',
      route: `/dashboard/${citySlug}/map`,
    },
  ];

  const additionalFeatures = [
    {
      title: 'Hotels & Stays',
      icon: <Building2 className="w-5 h-5" />,
      color: 'from-[#A2DBFA] to-[#6EC5F8]',
      route: `/dashboard/${citySlug}/explore/hotels`,
    },
    {
      title: 'Transportation',
      icon: <Car className="w-5 h-5" />,
      color: 'from-[#E67E50] to-[#D86A47]',
      route: `/dashboard/${citySlug}/transportation`,
    },
    {
      title: 'Prep Essentials',
      icon: <FileText className="w-5 h-5" />,
      color: 'from-[#BC8CF2] to-[#A073E8]',
      route: `/dashboard/${citySlug}/prep`,
    },
    {
      title: 'Language Guide',
      icon: <Languages className="w-5 h-5" />,
      color: 'from-[#C6F755] to-[#A8D946]',
      route: `/dashboard/${citySlug}/language`,
    },
  ];

  /* ---------------------- use real reviews from API ---------------------- */
  const [reviews, setReviews] = useState([]);

  function timeAgo(isoLike) {
    const d = new Date(isoLike);
    const diff = Math.max(0, Date.now() - d.getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins} min${mins > 1 ? 's' : ''} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!decodedCity) return;
      try {
        const res = await fetch(
          `/api/comments/${encodeURIComponent(decodedCity)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const j = await res.json();
        if (!Array.isArray(j?.comments) || cancelled) return;

        const mapped = j.comments.map((c) => {
          const iso = c?.postTime || c?.editTime || new Date().toISOString();
          return {
            id: c?._id || c?.id ? String(c._id || c.id) : undefined,
            name: 'Traveler', // backend stores ObjectId in `user`
            rating: typeof c?.stars === 'number' ? c.stars : 5,
            comment: c?.content || '',
            date: timeAgo(iso),
            ts: new Date(iso).getTime(), // numeric timestamp for sorting
          };
        });

        setReviews(mapped);
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [decodedCity]);
  /* ------------------------------------------------------------------------------- */

  // Derived display pieces
  const showCityError = !cityLoading && !!cityError;
  const showWeatherError = !weatherLoading && !!weatherError;

  const heroSummary =
    (cityData && cityData.summary) ||
    `Discover ${decodedCity}'s unique blend of neighborhoods, landmarks, and local flavor.`;

  const heroSrc = cityData?.image || REMOTE_FALLBACK;

  const weatherTemp =
    typeof weather?.tempF === 'number'
      ? `${Math.round(weather.tempF)}°F`
      : typeof weather?.tempC === 'number'
        ? `${Math.round(weather.tempC)}°C`
        : '—';

  const handleGoToPlan = () => {
    const start = localStorage.getItem('travelogStartDate');
    const end = localStorage.getItem('travelogEndDate');

    if (start && end) {
      router.push(
        `/dashboard/${citySlug}/plan?start=${encodeURIComponent(
          start
        )}&end=${encodeURIComponent(end)}`
      );
    } else {
      alert('Missing trip data!');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="flex justify-between items-center px-6 py-2">
          <button
            className="p-2 mt-2 mb-3 rounded-full hover:bg-gray-100"
            onClick={() => navigateWithLoader('/')}
          >
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <button
            onClick={() => setIsMenuOpen(true)}
            className="w-12 h-12 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative px-6 pt-8 pb-6">
        <div className="relative w-full h-64 rounded-3xl overflow-hidden shadow-2xl mb-6">
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10" />
          <Image
            src={heroSrc}
            alt={`${decodedCity} landscape`}
            fill
            className="object-cover"
            priority
            unoptimized={false}
          />
          <div className="absolute bottom-6 left-6 right-6 z-20 text-white">
            <h1 className="text-3xl font-bold mb-2">
              {decodedCity}
              {cityData?.country ? `, ${cityData.country}` : ''}
            </h1>
            <p className="text-white/90 text-sm leading-relaxed">
              {cityLoading
                ? 'Loading city overview…'
                : showCityError
                  ? 'No summary available.'
                  : heroSummary}
            </p>
          </div>
        </div>

        {/* Weather */}
        <button
          onClick={() => router.push(`/dashboard/${citySlug}/weather`)}
          className="w-full bg-gradient-to-r from-[#6EC5F8] to-[#3CA1DA] rounded-2xl p-6 text-white shadow-lg mb-6 transition-all duration-200 transform hover:scale-105 text-left"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {weatherLoading ? (
                <Sun className="w-8 h-8 animate-pulse" />
              ) : (
                <WeatherIcon />
              )}
              <div>
                <p className="text-2xl font-bold">
                  {weatherLoading ? '—' : weatherTemp}
                </p>
                <p className="text-white/80">
                  {weatherLoading
                    ? 'Fetching weather…'
                    : showWeatherError
                      ? 'Weather unavailable'
                      : weather?.description ||
                        weather?.condition ||
                        'Current conditions'}
                </p>
              </div>
            </div>
            <div className="text-right text-white/80">
              <div className="flex items-center mb-1">
                <Calendar className="w-4 h-4 mr-2" />
                <span className="text-xs">{today}</span>
              </div>
              <div className="flex items-center">
                <MapPin className="w-4 h-4 mr-2" />
                <span className="text-sm">{decodedCity}</span>
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="px-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Explore {decodedCity}
        </h2>
        <div className="grid grid-cols-2 gap-4 auto-rows-fr">
          {quickActions.map((action, idx) => (
            <button
              key={idx}
              onClick={() => router.push(action.route)}
              className={`${action.colors} ${action.size} rounded-2xl text-white p-6 shadow-lg flex flex-col justify-between transition-all duration-200 transform hover:scale-105 hover:shadow-xl`}
            >
              <div>
                {/* render icon component type */}
                {React.createElement(action.icon, { className: 'w-6 h-6' })}
              </div>
              <div>
                <h3 className="font-semibold">{action.title}</h3>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="px-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Plan Your Trip</h2>
        <div className="grid grid-cols-2 gap-3">
          {additionalFeatures.map((feature, idx) => (
            <button
              key={idx}
              onClick={() => router.push(feature.route)}
              className={`bg-gradient-to-r ${feature.color} text-white p-4 rounded-xl flex items-center space-x-3 transition-all duration-200 transform hover:scale-105`}
            >
              {feature.icon}
              <span className="text-sm font-medium">{feature.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="px-6 mb-8">
        <button
          onClick={handleGoToPlan}
          className="w-full bg-white border-2 border-[#4EB6E9] text-[#4EB6E9] py-4 rounded-2xl font-semibold text-lg shadow-xl transition-all duration-200 transform hover:scale-105"
        >
          Create My Trip Plan
        </button>
      </div>

      {/* Reviews (now from API) */}
      <div className="px-6 mb-8">
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Traveler Reviews</h2>
          <button
            onClick={() => router.push(`/dashboard/${citySlug}/reviews`)}
            className="text-[#3CA1DA] text-sm font-medium hover:underline"
          >
            View All
          </button>
        </div>
        <div className="space-y-4">
          {[...reviews]
            .sort((a, b) => b.rating - a.rating || b.ts - a.ts)
            .slice(0, 2)
            .map((review) => (
              <div
                key={review.id || Math.random()}
                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
              >
                <div className="flex items-start space-x-4">
                  <User className="w-6 h-6 mt-1" style={{ color: brandBlue }} />
                  <div className="flex-1">
                    <div className="flex justify-between mb-2">
                      <h4 className="font-semibold text-gray-900">
                        {review.name}
                      </h4>
                      <div className="flex space-x-1">
                        {[...Array(review.rating)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-4 h-4 text-yellow-400 fill-current"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm mb-2">
                      {review.comment}
                    </p>
                    <p className="text-gray-400 text-xs">{review.date}</p>
                  </div>
                </div>
              </div>
            ))}

          {decodedCity && reviews.length === 0 && (
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-sm text-gray-500">
              No reviews yet. Be the first to post one!
            </div>
          )}
        </div>
      </div>

      {/* BurgerMenu and EditProfileOverlay*/}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40"
              onClick={() => setIsMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="fixed inset-y-0 right-0 z-50 w-[90%] max-w-xs"
            >
              <BurgerMenu
                onClose={() => setIsMenuOpen(false)}
                onEditProfile={() => {
                  setIsMenuOpen(false);
                  setShowEditProfile(true);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {showEditProfile && (
        <EditProfileOverlay
          onClose={() => setShowEditProfile(false)}
          user={user}
        />
      )}
    </div>
  );
}
