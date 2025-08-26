'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  X,
  MapPin,
  Star,
  Clock,
  DollarSign,
  ExternalLink,
  Navigation,
  Train,
  Bus,
  Plane,
  Globe,
  ChevronRight,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { getIdToken } from '@/utils/getIdToken';

const API_BASE = '/api/maps/activities';

// ————— utils —————
const safeDecode = (s = '') => {
  try {
    let prev = String(s),
      cur = decodeURIComponent(prev);
    while (cur !== prev) {
      prev = cur;
      cur = decodeURIComponent(prev);
    }
    return cur;
  } catch {
    return String(s);
  }
};

const ONE_DAY = 24 * 60 * 60 * 1000;
const keyActivities = (city) =>
  `maps:activities:${String(city).toLowerCase()}:all:transportation`;
const keyPlace = (placeId) => `maps:place:${placeId}`;

const readCache = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj?.fetchedAt || Date.now() - obj.fetchedAt > ONE_DAY) return null;
    return obj.data;
  } catch {
    return null;
  }
};
const writeCache = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify({ fetchedAt: Date.now(), data }));
  } catch {}
};

const toDollar = (level) => {
  switch (String(level || '').toUpperCase()) {
    case 'PRICE_LEVEL_FREE':
      return 'Free';
    case 'PRICE_LEVEL_INEXPENSIVE':
      return '$';
    case 'PRICE_LEVEL_MODERATE':
      return '$$';
    case 'PRICE_LEVEL_EXPENSIVE':
      return '$$$';
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return '$$$$';
    default:
      return '';
  }
};

const guessType = (name = '', address = '') => {
  const s = `${name} ${address}`;
  if (/\b(airport|shuttle|terminal|airline)s?\b/i.test(s)) return 'airport';
  if (/\b(bus|coach|terminal)\b/i.test(s)) return 'bus';
  if (/\b(train|rail|metro|subway|trolley|station|transit center)\b/i.test(s))
    return 'metro';
  return 'metro';
};

const iconFor = (type) =>
  type === 'bus' ? (
    <Bus className="w-5 h-5" />
  ) : type === 'airport' ? (
    <Plane className="w-5 h-5" />
  ) : (
    <Train className="w-5 h-5" />
  );

const colorFor = (type) =>
  type === 'bus'
    ? 'bg-green-100 text-green-700 border-green-200'
    : type === 'airport'
      ? 'bg-purple-100 text-purple-700 border-purple-200'
      : 'bg-blue-100 text-blue-700 border-blue-200';

const defaultServices = (t) =>
  t === 'bus'
    ? ['Local Routes', 'Regional', 'Express']
    : t === 'airport'
      ? ['Airport Shuttle', 'Express', 'Luggage']
      : ['Subway/Metro', 'Light Rail', 'Express'];

const defaultAmenities = (t) =>
  t === 'bus'
    ? ['24/7', 'Security', 'Ticket Booth', 'Waiting Area']
    : t === 'airport'
      ? ['WiFi', 'A/C', 'Luggage Storage', 'Tracking']
      : ['WiFi', 'Restrooms', 'Accessibility', 'Parking'];

const gmapsLink = (name, address) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name} ${address || ''}`
  )}`;

/* ---------- image ---------- */
function TransitImage({ photoName, alt }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!photoName) return;
    let url = '';
    let aborted = false;

    (async () => {
      try {
        const res = await fetch(
          `/api/maps/img/${encodeURIComponent(photoName)}`,
          {
            cache: 'no-store',
            headers: { height: '800' },
          }
        );
        if (!res.ok || aborted) return;
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        setSrc(url);
      } catch {}
    })();

    return () => {
      aborted = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoName]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className="w-full h-48 object-cover"
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.display = 'none';
      }}
    />
  );
}

/* ---------- results shaping ---------- */
const extractPlaces = (data) => {
  if (!data) return [];

  const pools = [
    data.places,
    data.results,
    data.activities,
    data.data?.places,
    data.data?.results,
    Array.isArray(data) ? data : null,
  ].filter(Boolean);

  let out = [];
  for (const pool of pools) {
    if (Array.isArray(pool)) out = out.concat(pool);
    else if (pool && typeof pool === 'object')
      out = out.concat(Object.values(pool));
  }
  if (!out.length && data.place) out.push(data.place);
  if (!out.length && data.result) out.push(data.result);

  return out;
};

// De-dupe by id|name|address
const uniqPlaces = (arr) => {
  const seen = new Set();
  return arr.filter((p) => {
    const b = p?.place || p;
    const name = b?.displayName?.text || b?.displayName || b?.name || '';
    const address = b?.formattedAddress || b?.address || '';
    const key = (b?.id || p?.placeId || '') + '|' + name + '|' + address;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// ————— page —————
export default function TransportationPage() {
  const { destination } = useParams();
  const router = useRouter();

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  const city = useMemo(
    () =>
      safeDecode(
        Array.isArray(destination) ? destination[0] : destination || ''
      ),
    [destination]
  );

  // data + paging state
  const [items, setItems] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [err, setErr] = useState('');

  const sentinelRef = useRef(null);
  const idsRef = useRef(new Set());
  const canLoadMoreRef = useRef(true);
  const fetchingRef = useRef(false);
  const emptyPagesRef = useRef(0);

  // reset key
  const fetchKey = useMemo(() => `${city}::transportation`, [city]);

  // Build UI item from a backend record
  const buildStation = (doc, existing, idx) => {
    const b = doc?.place || doc;
    const name = b?.displayName?.text || b?.displayName || b?.name || 'Transit';
    const address = b?.formattedAddress || b?.address || '';
    const rating = b?.rating ?? null;
    const reviews = b?.userRatingCount || b?.reviews || 0;
    const price = toDollar(b?.priceLevel);
    const type = guessType(name, address);
    const photoName = b?.photos?.[0]?.name || b?.photos?.[0]?.photoName;

    return {
      id: b?.id || doc?.placeId || `${name}|${address}|${idx}`,
      name,
      address,
      rating,
      reviews,
      cost: price || '$',
      type,
      hours:
        b?.regularOpeningHours?.openNow != null
          ? b.regularOpeningHours.openNow
            ? 'Open now'
            : 'Closed now'
          : b?.openNow != null
            ? b.openNow
              ? 'Open now'
              : 'Closed now'
            : 'Hours vary',
      services: defaultServices(type),
      amenities: defaultAmenities(type),
      mapUrl: b?.googleMapsUri || b?.mapUri || gmapsLink(name, address),
      websiteUrl:
        b?.websiteUri ||
        b?.website ||
        b?.googleMapsUri ||
        gmapsLink(name, address),
      photoName,
    };
  };

  // fetch a batch (cache-first only for the very first page)
  async function fetchBatch({ useCache }) {
    const key = keyActivities(city);
    if (useCache) {
      const cached = readCache(key);
      const fromCache = Array.isArray(cached?.places)
        ? cached.places
        : uniqPlaces(extractPlaces(cached));
      if (fromCache?.length) return fromCache;
    }

    const res = await fetch(`${API_BASE}/${encodeURIComponent(city)}`, {
      cache: 'no-store',
      headers: {
        activityType: 'transportation',
        detailed: 'true',
        authorization: `Bearer ${await getIdToken()}`,
      },
    });

    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(
        j?.message || `Activities request failed (${res.status})`
      );
    }
    const data = await res.json();
    const arr = uniqPlaces(extractPlaces(data));
    if (useCache) writeCache(key, { places: arr });
    return arr;
  }

  // Load a page (initial or next), duplicate of food page’s control flow
  async function loadMore(isInitial = false) {
    if (fetchingRef.current) return;
    if (!isInitial && !canLoadMoreRef.current) return;

    fetchingRef.current = true;
    setErr('');
    if (isInitial) setInitialLoading(true);
    else setLoadingMore(true);

    try {
      const arr = await fetchBatch({ useCache: isInitial });

      const byId = new Map(items.map((it) => [it.id, it]));
      let added = 0;
      const rawTotal = Array.isArray(arr) ? arr.length : 0;

      for (let i = 0; i < rawTotal; i++) {
        const doc = arr[i];
        const b = doc?.place || doc;
        const name = b?.displayName?.text || b?.displayName || b?.name || '';
        const address = b?.formattedAddress || b?.address || '';
        const tentativeId = b?.id || doc?.placeId || `${name}|${address}|${i}`;
        const existing = byId.get(tentativeId);

        const station = buildStation(doc, existing, i);

        if (!idsRef.current.has(station.id)) {
          idsRef.current.add(station.id);
          byId.set(station.id, station);
          added++;
        }
      }

      setItems([...byId.values()]);

      // update cache with growing list
      const k = keyActivities(city);
      const existing = readCache(k) || {};
      writeCache(k, {
        places: [
          ...(Array.isArray(existing.places)
            ? existing.places
            : uniqPlaces(extractPlaces(existing))),
          ...arr,
        ],
      });

      if (rawTotal === 0) {
        canLoadMoreRef.current = false;
      } else if (added === 0) {
        emptyPagesRef.current += 1;
        if (emptyPagesRef.current >= 3) canLoadMoreRef.current = false;
      } else {
        emptyPagesRef.current = 0;
      }
    } catch (e) {
      setErr(e?.message || 'Failed to load transit places');
    } finally {
      fetchingRef.current = false;
      setInitialLoading(false);
      setLoadingMore(false);
    }
  }

  // Reset & get first page whenever the city changes
  useEffect(() => {
    if (!city) return;
    idsRef.current = new Set();
    canLoadMoreRef.current = true;
    emptyPagesRef.current = 0;
    setItems([]);
    setErr('');
    loadMore(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  // Infinite scroll via viewport observer
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (
          entry.isIntersecting &&
          !initialLoading &&
          !loadingMore &&
          canLoadMoreRef.current
        ) {
          loadMore(false);
        }
      },
      { root: null, rootMargin: '800px', threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [initialLoading, loadingMore, fetchKey]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            Transit Information
          </h1>
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200"
          >
            <span className="font-medium">Close</span>
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {initialLoading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="animate-pulse bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
              >
                <div className="h-4 w-40 bg-gray-200 rounded mb-3" />
                <div className="h-3 w-64 bg-gray-200 rounded mb-4" />
                <div className="h-24 w-full bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        )}

        {!initialLoading && err && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg whitespace-pre-wrap">
            {err}
          </div>
        )}

        {!initialLoading && !err && items.length === 0 && (
          <div className="p-6 bg-white rounded-2xl border border-gray-100 text-gray-600">
            No transit results for <span className="font-semibold">{city}</span>{' '}
            yet.
          </div>
        )}

        {!initialLoading && !err && items.length > 0 && (
          <div className="space-y-6">
            {items.map((station) => (
              <div
                key={station.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-300"
              >
                {station.photoName && (
                  <TransitImage
                    photoName={station.photoName}
                    alt={station.name}
                  />
                )}

                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div
                          className={`p-2 rounded-lg border ${colorFor(station.type)}`}
                        >
                          {iconFor(station.type)}
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-gray-900">
                            {station.name}
                          </h2>
                          <div className="flex items-center space-x-1 text-gray-600 mt-1">
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm">{station.address}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 mb-3">
                        {typeof station.rating === 'number' ? (
                          <div className="flex items-center space-x-1 bg-yellow-50 px-3 py-1 rounded-full">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-semibold text-gray-900">
                              {station.rating}
                            </span>
                            <span className="text-gray-600 text-sm">
                              ({station.reviews})
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1 bg-gray-50 px-3 py-1 rounded-full text-gray-600">
                            <Star className="w-4 h-4" />
                            <span className="text-sm">No ratings</span>
                          </div>
                        )}
                        {station.cost && (
                          <div className="flex items-center space-x-1 text-gray-600">
                            <DollarSign className="w-4 h-4" />
                            <span className="font-medium">{station.cost}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-start space-x-2 text-sm mb-4">
                        <Clock className="w-4 h-4 text-gray-500 mt-0.5" />
                        <span className="text-gray-600">{station.hours}</span>
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 mb-3">
                            Services
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {station.services.map((s, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 mb-3">
                            Amenities
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {station.amenities.map((a, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-1 bg-gray-50 text-gray-700 text-xs font-medium rounded-full border border-gray-200"
                              >
                                {a}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3 mt-6">
                        <a
                          href={station.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                        >
                          <Navigation className="w-4 h-4" />
                          <span className="font-medium">View Map</span>
                        </a>

                        <a
                          href={station.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                        >
                          <Globe className="w-4 h-4" />
                          <span className="font-medium">Website</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* sentinel for infinite scroll */}
            <div ref={sentinelRef} className="h-10" />

            {loadingMore && (
              <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                  <div
                    key={`more-${i}`}
                    className="animate-pulse bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
                  >
                    <div className="h-4 w-40 bg-gray-200 rounded mb-3" />
                    <div className="h-3 w-64 bg-gray-200 rounded mb-4" />
                    <div className="h-24 w-full bg-gray-100 rounded" />
                  </div>
                ))}
              </div>
            )}

            {/* status + manual trigger */}
            <div className="mt-4 text-center text-sm text-gray-500">
              {loadingMore
                ? 'Loading more…'
                : canLoadMoreRef.current
                  ? 'Scroll to load more'
                  : 'No more results'}
            </div>
            {canLoadMoreRef.current && !loadingMore && (
              <div className="mt-3 flex justify-center">
                <button
                  onClick={() => loadMore(false)}
                  className="px-4 py-2 text-sm font-medium text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-50"
                >
                  Load more
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">
                Need More Help?
              </h3>
              <p className="text-sm text-gray-600">
                Get real-time transit updates and route planning.
              </p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `transit in ${city}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              <span className="font-medium">Get Directions</span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
