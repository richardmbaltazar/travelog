'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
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
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getDashboardWithCache } from '@/lib/cityDataCache';
import { getIdToken } from '@/utils/getIdToken';

// --- Global loader helpers (copied design) ---
const brandBlue = '#4EB6E9';

function showGlobalLoader() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('global-loading')) return;

  const el = document.createElement('div');
  el.id = 'global-loading';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = `
    position: fixed; inset: 0; z-index: 2147483647;
    background: rgba(255,255,255,0.9);
    -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center;
  `;
  const spinner = document.createElement('div');
  spinner.style.cssText = `
    width: 48px; height: 48px; border-radius: 9999px;
    border: 4px solid ${brandBlue}33; border-top-color: ${brandBlue};
    animation: global-spin 0.9s linear infinite;
  `;
  const style = document.createElement('style');
  style.innerHTML = `@keyframes global-spin { to { transform: rotate(360deg); } }`;
  el.appendChild(style);
  el.appendChild(spinner);
  document.body.appendChild(el);
}

// --- Component ---
export default function DashboardPage() {
  const router = useRouter();
  const { destination } = useParams();
  const searchParams = useSearchParams();
  const [user, authLoading] = useAuthState(auth);

  // tripId from URL
  const tripId = searchParams.get('tripId') || '';
  const [tripTitle, setTripTitle] = useState('');
  const [tripTitleLoading, setTripTitleLoading] = useState(false);

  // Canonical decoded city (for display / fetching)
  const decodedCity = useMemo(
    () => decodeURIComponent(String(destination || '')).trim(),
    [destination]
  );

  // Resolve and show trip title in header (no localStorage; wait for auth)
  useEffect(() => {
    let abort = false;

    (async () => {
      const fallbackTitle = decodedCity || '';

      // Wait for Firebase auth to resolve
      if (authLoading) return;

      // If no tripId or no user, just show city name
      if (!tripId || !user) {
        if (!abort) setTripTitle(fallbackTitle);
        return;
      }

      // Require a token to avoid 500s in /api/trips (verifyUser)
      const token = await getIdToken().catch(() => null);
      if (!token) {
        if (!abort) setTripTitle(fallbackTitle);
        return;
      }

      try {
        setTripTitleLoading(true);
        const res = await fetch('/api/trips', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (!res.ok) {
          if (!abort) setTripTitle(fallbackTitle);
          return;
        }

        const data = await res.json();
        const trips = Array.isArray(data) ? data : data?.trips || [];
        const doc = trips.find((t) => String(t._id || t.id) === String(tripId));

        if (!abort) setTripTitle(doc?.title || fallbackTitle);
      } catch {
        if (!abort) setTripTitle(fallbackTitle);
      } finally {
        if (!abort) setTripTitleLoading(false);
      }
    })();

    return () => {
      abort = true;
    };
  }, [authLoading, user, tripId, decodedCity]);

  // Helper to append tripId to any internal href
  const withTrip = useMemo(() => {
    return (href) => {
      if (!tripId) return href;
      const hasQuery = href.includes('?');
      return `${href}${hasQuery ? '&' : '?'}tripId=${encodeURIComponent(tripId)}`;
    };
  }, [tripId]);

  // Canonical slug (for URLs only)
  const citySlug = useMemo(
    () => encodeURIComponent(decodedCity),
    [decodedCity]
  );

  // sheet/menu state
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  // NEW: hero expand state
  const [heroOpen, setHeroOpen] = useState(false);

  // city & weather state
  const [cityData, setCityData] = useState(null);
  const [cityLoading, setCityLoading] = useState(true);
  const [cityError, setCityError] = useState(null);

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(null);

  // Precomputed CTA href (so CTA can be a Link)
  const [planHref, setPlanHref] = useState(null);

  // remote fallback
  const REMOTE_FALLBACK =
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/512px-No_image_available.svg.png';

  // Auth gate (keep programmatic redirect)
  useEffect(() => {
    if (!authLoading && !user) router.replace('/');
  }, [user, authLoading, router]);

  // Remove global loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  // Navigate with loader (copied design)
  const navigateWithLoader = (href) => {
    showGlobalLoader();
    requestAnimationFrame(() => router.push(href));
  };

  function toYMD(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  }

  // get a readable city name for the URL; fall back to decodedCity
  function cityNameFromTrip(trip, fallbackName) {
    // your Trip.destination is an ObjectId string, so use the title prefix
    if (trip?.title) return trip.title.split(' (')[0].trim();
    return fallbackName || '';
  }

  // Compute plan href from tripId (wait for auth + require token)
  useEffect(() => {
    let abort = false;

    (async () => {
      if (authLoading) return; // wait for Firebase to be ready
      if (!user) {
        // not signed in
        if (!abort) setPlanHref(null);
        return;
      }
      if (!tripId) {
        // no tripId in URL
        if (!abort) setPlanHref(null);
        return;
      }

      const token = await getIdToken().catch(() => null);
      if (!token) {
        // no token yet → avoid 500 on server
        if (!abort) setPlanHref(null);
        return;
      }

      try {
        const res = await fetch('/api/trips', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) {
          console.error('GET /api/trips failed:', res.status);
          if (!abort) setPlanHref(null);
          return;
        }

        const payload = await res.json();
        const trips = Array.isArray(payload) ? payload : payload?.trips || [];
        const trip = trips.find(
          (t) => String(t._id || t.id) === String(tripId)
        );
        if (!trip) {
          if (!abort) setPlanHref(null);
          return;
        }

        const cityName = cityNameFromTrip(
          trip,
          decodeURIComponent(String(destination || '')).trim()
        );
        const citySlugForPlan = encodeURIComponent(cityName);

        const params = new URLSearchParams();
        const start = toYMD(trip.startDate);
        const end = toYMD(trip.endDate);
        if (start) params.set('start', start);
        if (end) params.set('end', end);
        params.set('tripId', String(trip._id || trip.id));

        if (!abort) {
          setPlanHref(
            `/dashboard/${citySlugForPlan}/plan?${params.toString()}`
          );
        }
      } catch (e) {
        console.error('planHref build error:', e);
        if (!abort) setPlanHref(null);
      }
    })();

    return () => {
      abort = true;
    };
    // 🔁 recompute when auth becomes ready, user signs in/out, the URL tripId changes, or destination fallback changes
  }, [authLoading, user, tripId, destination]);

  const truncate = (text, maxLength) =>
    text.length > maxLength ? text.slice(0, maxLength) + '…' : text;

  // LOAD: City (cached)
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

  // LOAD: Weather (live)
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

  // --- Reviews from API (preserved functionality) ---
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

  // minimal: letter avatar helper used for review owner profile
  function letterAndColor(name, seed) {
    const base = (name && name.trim()) || seed || 'User';
    const letter = base.charAt(0).toUpperCase() || 'U';
    const palette = [
      '#F4511E',
      '#D81B60',
      '#8E24AA',
      '#3949AB',
      '#1E88E5',
      '#039BE5',
      '#00897B',
      '#43A047',
      '#7CB342',
      '#F9A825',
    ];
    const key = (seed || name || 'user').toLowerCase();
    const hash = Array.from(key).reduce((a, c) => a + c.charCodeAt(0), 0);
    const color = palette[hash % palette.length];
    return { letter, color };
  }
  function LetterAvatar({ name, seed, size = 48 }) {
    const { letter, color } = letterAndColor(name, seed);
    return (
      <div
        className="rounded-full border border-gray-200 flex items-center justify-center text-white font-semibold select-none mt-1"
        style={{ width: size, height: size, backgroundColor: color }}
        aria-label={`${name}'s avatar`}
      >
        {letter}
      </div>
    );
  }

  // read likes saved in comments page to rank here
  const likesStorageKey = `commentLikes:${decodedCity}:${user?.uid || 'anon'}`;
  function loadLikedIds() {
    if (typeof window === 'undefined') return new Set();
    try {
      const raw = localStorage.getItem(likesStorageKey);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }
  function applyLocalLikes(list) {
    const liked = loadLikedIds();
    return list.map((r) => {
      const isLiked = r.id && liked.has(r.id);
      const base = Number.isFinite(r.likes) ? r.likes : 0;
      return {
        ...r,
        liked: isLiked,
        likes: isLiked ? Math.max(1, base) : base,
      };
    });
  }

  // fetch DB profile so dashboard avatar seeds match other pages
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch('/api/user', {
          headers: { Authorization: `${token}` },
          cache: 'no-store',
        });
        if (res.ok && !cancelled) setProfile(await res.json());
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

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
          const ownerName = c?.user?.name || 'Traveler';
          const commenterUid = c?.user?.uid || null;

          // same seeding rule as other pages:
          // if it's *my* comment, seed with my email (or uid) so color matches;
          // otherwise seed with commenter uid (or name).
          const isMe = !!(
            user?.uid &&
            commenterUid &&
            String(commenterUid) === String(user.uid)
          );
          const mySeedForColor =
            profile?.email || user?.email || user?.uid || ownerName;
          const seed = isMe ? mySeedForColor : commenterUid || ownerName;

          return {
            id: c?._id || c?.id ? String(c._id || c.id) : undefined,
            userUid: commenterUid, // keep for later re-seeding when profile loads
            name: ownerName, // reflect username
            seed, // stable avatar seed
            rating: typeof c?.stars === 'number' ? c.stars : 5,
            comment: c?.content || '',
            date: timeAgo(iso),
            ts: new Date(iso).getTime(),
            likes: 0,
            liked: false,
          };
        });

        setReviews(applyLocalLikes(mapped));
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [decodedCity, user?.uid, profile?.email, user?.email]);

  // If profile email arrives later, update seeds for *my* existing comments (color snap)
  useEffect(() => {
    if (!user?.uid) return;
    const email = profile?.email || user?.email;
    if (!email) return;
    setReviews((prev) =>
      prev.map((r) =>
        r.userUid && String(r.userUid) === String(user.uid)
          ? { ...r, seed: email }
          : r
      )
    );
  }, [user?.uid, profile?.email, user?.email]);

  // Derived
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

  // Pastel palette helpers (copied design)
  const pastel = {
    orange: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      hoverBg: 'hover:bg-orange-100',
      hoverBorder: 'hover:border-orange-300',
      icon: 'text-orange-500',
    },
    blue: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      hoverBg: 'hover:bg-blue-100',
      hoverBorder: 'hover:border-blue-300',
      icon: 'text-blue-500',
    },
    green: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      hoverBg: 'hover:bg-green-100',
      hoverBorder: 'hover:border-green-300',
      icon: 'text-green-500',
    },
    purple: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      hoverBg: 'hover:bg-purple-100',
      hoverBorder: 'hover:border-purple-300',
      icon: 'text-purple-500',
    },
    sky: {
      bg: 'bg-sky-50',
      border: 'border-sky-200',
      hoverBg: 'hover:bg-sky-100',
      hoverBorder: 'hover:border-sky-300',
      icon: 'text-sky-500',
    },
    lime: {
      bg: 'bg-lime-50',
      border: 'border-lime-200',
      hoverBg: 'hover:bg-lime-100',
      hoverBorder: 'hover:border-lime-300',
      icon: 'text-lime-500',
    },
  };

  const quickActions = [
    {
      title: 'Things to Know',
      icon: BookOpen,
      colors: pastel.orange,
      size: 'col-span-1 row-span-2',
      href: `/dashboard/${citySlug}/prep`,
    },
    {
      title: 'Places to Visit',
      icon: Camera,
      colors: pastel.blue,
      size: 'col-span-1 row-span-3',
      href: `/dashboard/${citySlug}/explore/places-to-visit`,
    },
    {
      title: 'Food & Dining',
      icon: Utensils,
      colors: pastel.green,
      size: 'col-span-1 row-span-3',
      href: `/dashboard/${citySlug}/explore/food`,
    },
    {
      title: 'Transportation',
      icon: Map,
      colors: pastel.purple,
      size: 'col-span-1 row-span-2',
      href: `/dashboard/${citySlug}/transportation`,
    },
  ];

  const additionalFeatures = [
    {
      title: 'Hotels & Stays',
      icon: Building2,
      colors: pastel.sky,
      href: `/dashboard/${citySlug}/explore/hotels`,
    },
    {
      title: 'Language Guide',
      icon: Languages,
      colors: pastel.lime,
      href: `/dashboard/${citySlug}/language`,
    },
  ];

  // (optional) lock page scroll when modal open
  useEffect(() => {
    if (!heroOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [heroOpen]);

  // (optional) close on Escape
  useEffect(() => {
    if (!heroOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setHeroOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [heroOpen]);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="flex items-center px-6 py-2 gap-3">
          <Link
            href="/"
            onClick={showGlobalLoader}
            className="p-2 mt-2 mb-3 rounded-full hover:bg-gray-100"
            aria-label="Back"
            prefetch
          >
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </Link>

          {/* Centered trip title */}
          <div className="flex-1 text-center">
            {tripTitle ? (
              <span
                className="inline-block max-w-[60vw] truncate text-sm sm:text-base font-semibold text-gray-800"
                title={tripTitle}
              >
                {tripTitle}
              </span>
            ) : (
              <span className="inline-block text-sm sm:text-base text-gray-400 select-none">
                {tripTitleLoading ? 'Loading trip…' : decodedCity}
              </span>
            )}
          </div>

          <button
            onClick={() => setIsMenuOpen(true)}
            className="w-12 h-12 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Hero Section (click to expand) */}
      <div className="relative px-6 pt-8 pb-6">
        <button
          type="button"
          onClick={() => setHeroOpen(true)}
          className="relative w-full h-64 rounded-3xl overflow-hidden shadow-2xl mb-6 text-left cursor-pointer focus:outline-none focus:ring-4 focus:ring-sky-300"
          aria-label="Open city overview"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10" />
          <Image
            src={heroSrc}
            alt={`${decodedCity} landscape`}
            fill
            className="object-cover"
            priority
          />
          <div className="absolute bottom-6 left-6 right-6 z-20 text-white">
            <h1 className="text-3xl font-bold mb-2">
              {decodedCity}
              {cityData?.country ? `, ${cityData.country}` : ''}
            </h1>
            <p className="text-white/90 text-sm leading-relaxed">
              {cityLoading
                ? 'Loading city overview…'
                : cityError
                  ? 'No summary available.'
                  : truncate(heroSummary, 150)}
            </p>
          </div>
        </button>

        {/* Weather Card (as Link) */}
        <Link
          href={withTrip(`/dashboard/${citySlug}/weather`)}
          onClick={showGlobalLoader}
          className="w-full block bg-gradient-to-r from-[#6EC5F8] to-[#3CA1DA] rounded-2xl p-6 text-white shadow-lg mb-6 transition-all duration-200 transform hover:scale-105"
          prefetch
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
                    : weatherError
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
        </Link>
      </div>

      {/* Quick Actions (Pastel) */}
      <div className="px-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Explore {decodedCity}
        </h2>
        <div className="grid grid-cols-2 gap-4 auto-rows-fr">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            const c = action.colors;
            return (
              <Link
                key={idx}
                href={withTrip(action.href)}
                onClick={showGlobalLoader}
                className={`${action.size} group rounded-2xl ${c.bg} border ${c.border} p-6 shadow-sm flex flex-col justify-between transition-all duration-200 transform-gpu hover:scale-105 hover:shadow-md ${c.hoverBg} ${c.hoverBorder}`}
                prefetch
              >
                <Icon className={`w-6 h-6 ${c.icon}`} />
                <h3 className="font-semibold text-gray-800">{action.title}</h3>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Features (Pastel) */}
      <div className="px-6 mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Plan Your Trip</h2>
        <div className="grid grid-cols-2 gap-3">
          {additionalFeatures.map((feature, idx) => {
            const Icon = feature.icon;
            const c = feature.colors;
            const href = feature.href && withTrip(feature.href);
            return href ? (
              <Link
                key={idx}
                href={href}
                onClick={showGlobalLoader}
                className={`group ${c.bg} border ${c.border} p-4 rounded-xl flex items-center space-x-3 transition-all duration-200 transform-gpu hover:scale-105 hover:shadow-md ${c.hoverBg} ${c.hoverBorder}`}
                prefetch
              >
                <Icon className={`w-5 h-5 ${c.icon}`} />
                <span className="text-sm font-medium text-gray-800">
                  {feature.title}
                </span>
              </Link>
            ) : (
              <div
                key={idx}
                className={`group ${c.bg} border ${c.border} p-4 rounded-xl flex items-center space-x-3`}
              >
                <Icon className={`w-5 h-5 ${c.icon}`} />
                <span className="text-sm font-medium text-gray-800">
                  {feature.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* CTA */}
      <div className="px-6 mb-8">
        {planHref ? (
          <Link
            href={planHref}
            onClick={showGlobalLoader}
            className="w-full block text-center bg-white border-2 border-[#4EB6E9] text-[#4EB6E9] py-4 rounded-2xl font-semibold text-lg shadow-xl transition-all duration-200 transform hover:scale-105"
            prefetch
          >
            Create My Trip Plan
          </Link>
        ) : (
          <button
            onClick={() => alert('Missing trip data!')}
            className="w-full bg-white border-2 border-[#4EB6E9] text-[#4EB6E9] py-4 rounded-2xl font-semibold text-lg shadow-xl"
          >
            Create My Trip Plan
          </button>
        )}
      </div>

      {/* Reviews (API-driven, design copied) */}
      <div className="px-6 mb-8">
        <div className="flex justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Traveler Reviews</h2>
          <Link
            href={withTrip(`/dashboard/${citySlug}/reviews`)}
            onClick={showGlobalLoader}
            className="text-sm font-medium hover:underline"
            style={{ color: brandBlue }}
            prefetch
          >
            View All
          </Link>
        </div>
        <div className="space-y-4">
          {[...reviews]
            .sort(
              (a, b) => b.likes - a.likes || b.rating - a.rating || b.ts - a.ts
            ) // most liked first
            .slice(0, 2)
            .map((review) => (
              <div
                key={review.id || Math.random()}
                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
              >
                <div className="flex items-start space-x-4">
                  {/* show owner profile avatar (letter+color) */}
                  <LetterAvatar
                    name={review.name}
                    seed={review.seed}
                    size={48}
                  />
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

      {/* Hero Dialog (expanded description) */}
      <AnimatePresence>
        {heroOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[60] bg-black/60"
              onClick={() => setHeroOpen(false)}
            />

            {/* Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="fixed inset-0 z-[70] flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="hero-dialog-title"
            >
              <div className="relative w-full max-w-3xl bg-white rounded-3xl overflow-hidden shadow-2xl">
                {/* Close */}
                <button
                  type="button"
                  onClick={() => setHeroOpen(false)}
                  className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/70"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Image header */}
                <div className="relative h-64 sm:h-80">
                  <Image
                    src={heroSrc}
                    alt={`${decodedCity} header`}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-14 text-white">
                    <h2
                      id="hero-dialog-title"
                      className="text-2xl sm:text-3xl font-bold"
                    >
                      {decodedCity}
                      {cityData?.country ? `, ${cityData.country}` : ''}
                    </h2>
                  </div>
                </div>

                {/* Full description */}
                <div className="p-6 max-h-[55vh] overflow-y-auto">
                  {cityLoading ? (
                    <p className="text-gray-500">Loading city overview…</p>
                  ) : cityError ? (
                    <p className="text-gray-500">No summary available.</p>
                  ) : (
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {heroSummary}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
