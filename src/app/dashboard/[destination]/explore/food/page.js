'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Search, Filter, MapPin, Star, DollarSign, Plus } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

/* ---------- helpers: slug + tiny cache ----------- */
const safeDecodeSlug = (s = '') => {
  try {
    let prev = String(s);
    let cur = decodeURIComponent(prev);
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
const keyActivities = (city, priceLevel) =>
  `maps:activities:${city.toLowerCase()}:${priceLevel || 'all'}:restaurants`;
const keyPlace = (placeId) => `maps:place:${placeId}`;

// read fresh by default; allowStale:true bypasses TTL for fallback
const readCache = (key, { allowStale = false } = {}) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj?.fetchedAt) return null;
    if (!allowStale && Date.now() - obj.fetchedAt > ONE_DAY) return null;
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

/* ---------- $ ↔ priceLevel mappings ---------- */
const PRICE_TO_LEVEL = {
  $: 'inexpensive',
  $$: 'moderate',
  $$$: 'expensive',
  $$$$: 'very expensive',
};
const LEVEL_TO_PRICE = {
  inexpensive: '$',
  moderate: '$$',
  expensive: '$$$',
  'very expensive': '$$$$',
};
const ALL_LEVELS = ['inexpensive', 'moderate', 'expensive', 'very expensive'];

// normalize Google price level (string/number) → '$'...'$$$$'
const googlePriceToDollar = (v) => {
  if (!v && v !== 0) return null;
  if (typeof v === 'string') {
    const s = v.toUpperCase();
    if (s.includes('VERY') && s.includes('EXPENSIVE')) return '$$$$';
    if (s.includes('EXPENSIVE')) return '$$$';
    if (s.includes('MODERATE')) return '$$';
    if (s.includes('INEXPENSIVE') || s.includes('CHEAP') || s.includes('FREE')) return '$';
    return null;
  }
  if (typeof v === 'number') {
    if (v <= 1) return '$';
    if (v === 2) return '$$';
    if (v === 3) return '$$$';
    if (v >= 4) return '$$$$';
  }
  return null;
};

const FALLBACK_IMG =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/512px-No_image_available.svg.png';

const PUBLIC_MAPS_KEY = process.env.NEXT_PUBLIC_MAPS_API_KEY;

// OSM static map as a no-key fallback (so you always show *something*)
const osmStatic = (lat, lng) =>
  typeof lat === 'number' && typeof lng === 'number'
    ? `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=15&size=800x600&markers=${lat},${lng},lightblue1`
    : FALLBACK_IMG;

// Google Places photo media URL (needs a public key in the browser)
const buildPhotoUrl = (photoRef, lat, lng) => {
  const KEY = process.env.NEXT_PUBLIC_MAPS_API_KEY; // safe to expose w/ referrer restrictions
  if (photoRef && KEY) {
    return `https://places.googleapis.com/v1/${photoRef}/media?maxHeightPx=800&key=${KEY}`;
  }
  if (typeof lat === 'number' && typeof lng === 'number') {
    const z = 15;
    const size = '400x300';
    return `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=${z}&size=${size}&markers=${lat},${lng}`;
  }
  return FALLBACK_IMG;
};


const metersToMiles = (m) => (typeof m === 'number' ? m / 1609.344 : null);
const haversineMiles = (a, b) => {
  if (!a || !b) return null;
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371000; // meters
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const d = 2 * R * Math.asin(Math.sqrt(h));
  return metersToMiles(d);
};

// bucket rating
const bucketStars = (r) => {
  const n = Number(r);
  if (!Number.isFinite(n)) return null;
  if (n >= 5) return 5;
  if (n >= 4) return 4;
  if (n >= 3) return 3;
  if (n >= 2) return 2;
  return 1;
};

export default function FoodFilterApp() {
  const router = useRouter();
  const { destination } = useParams();

  // city + slug
  const raw = Array.isArray(destination) ? destination[0] : (destination ?? '');
  const cityDecoded = useMemo(() => safeDecodeSlug(raw), [raw]);
  const citySlug = useMemo(() => encodeURIComponent(cityDecoded), [cityDecoded]);

  // Filters (multi-select)
  const [filters, setFilters] = useState({
    price: [], // '$', '$$', '$$$', '$$$$'
    distance: [], // ['< 5mi', '< 10mi', ...]
    rating: [], // [5,4,3,2,1]
    price: [], // '$', '$$', '$$$', '$$$$'
    distance: [], // ['< 5mi', '< 10mi', ...]
    rating: [], // [5,4,3,2,1]
    dietRestriction: '',
  });
  const [searchTerm, setSearchTerm] = useState('');

  const handleFilterChange = (category, value) => {
    setFilters((prev) => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter((x) => x !== value)
        ? prev[category].filter((x) => x !== value)
        : [...prev[category], value],
    }));
  };

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);
  const clearAllFilters = () =>
    setFilters({ price: [], distance: [], rating: [], dietRestriction: '' });

  // Networking state
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // ---------- Fetch & merge activities for selected (or ALL) price buckets ----------
  useEffect(() => {
    if (!cityDecoded) return;
    let abort = false;

    async function fetchForLevel(levelOrNull) {
      const key = keyActivities(cityDecoded, levelOrNull);

      // 1) Use fresh cache if available
      const cachedFresh = readCache(key);
      if (cachedFresh) return { from: levelOrNull, places: cachedFresh.places || [] };

      // 2) Otherwise, hit API
      const headers = { activityType: 'restaurants' };
      if (levelOrNull) headers.priceLevel = levelOrNull;

      try {
        const res = await fetch(
          `/api/maps/activities/${encodeURIComponent(cityDecoded)}`,
          { cache: 'no-store', headers }
        );
        if (!res.ok) {
          // 3) Fallback to stale cache if API isn't OK
          const cachedStale = readCache(key, { allowStale: true });
          if (cachedStale) return { from: levelOrNull, places: cachedStale.places || [] };

          const j = await res.json().catch(() => ({}));
          throw new Error(j?.message || `Activities request failed (${res.status})`);
        }
        const data = await res.json();
        const places = Array.isArray(data?.places) ? data.places : [];
        writeCache(key, { places });
        return { from: levelOrNull, places };
      } catch (e) {
        // 4) Network/other error -> stale fallback
        const cachedStale = readCache(key, { allowStale: true });
        if (cachedStale) return { from: levelOrNull, places: cachedStale.places || [] };
        throw e;
      }
    }

    async function load() {
      setLoading(true);
      setErr('');

      const selectedLevels = filters.price
        .map((d) => PRICE_TO_LEVEL[d])
        .filter(Boolean);

      // If no price filters selected, fetch union of ALL levels *plus* a generic query
      const levelsToFetch =
        selectedLevels.length ? selectedLevels : [null, ...ALL_LEVELS];

      try {
        const batches = await Promise.all(levelsToFetch.map((lvl) => fetchForLevel(lvl)));

        const byId = new Map();
        for (const batch of batches) {
          const fromLevel = batch.from;
          const derivedPriceTag = fromLevel ? LEVEL_TO_PRICE[fromLevel] : null;

          for (const p of batch.places) {
            const id =
              p.placeId ||
              p.id ||
              `${p.displayName?.text || p.name || ''}|${p.formattedAddress || p.vicinity || ''}`;

            const existing = byId.get(id);

            // searchText payload rarely has photos; details hydration will fill it
            const next = {
              id,
              placeId: p.placeId || p.id || null,
              name: p.displayName?.text || p.name || 'Unknown',
              address: p.formattedAddress || p.vicinity || '',
              image: existing?.image || FALLBACK_IMG,
              rating:
                typeof p.rating === 'number'
                  ? p.rating
                  : (existing?.rating ?? null),
              priceTag:
                googlePriceToDollar(p.priceLevel) ??
                existing?.priceTag ??
                derivedPriceTag,
              distanceMiles:
                typeof p.distanceMeters === 'number'
                  ? metersToMiles(p.distanceMeters)
                  : (existing?.distanceMiles ?? null),
              lat:
                p.location?.latLng?.latitude ??
                p.location?.latitude ??
                existing?.lat ??
                null,
              lng:
                p.location?.latLng?.longitude ??
                p.location?.longitude ??
                existing?.lng ??
                null,
              _noDetails: existing?._noDetails || false,
              _detailsError: existing?._detailsError || false,
              _noPhoto: existing?._noPhoto || false,
            };
            byId.set(id, next);
          }
        }

        if (!abort) {
          setItems([...byId.values()]);
          setLoading(false);
        }
      } catch (e) {
        if (!abort) {
          setErr(e?.message || 'Failed to load restaurants');
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      abort = true;
    };
  }, [cityDecoded, JSON.stringify(filters.price)]);

  // ---------- Hydrate images/price/rating WHEN NEEDED ----------
  const eqItem = (a, b) =>
    a &&
    b &&
    a.id === b.id &&
    a.placeId === b.placeId &&
    a.image === b.image &&
    a.priceTag === b.priceTag &&
    a.rating === b.rating &&
    a.lat === b.lat &&
    a.lng === b.lng &&
    a.distanceMiles === b.distanceMiles;

  const hydratingRef = useRef(false);

  useEffect(() => {
    let abort = false;

    const needsHydration = items.some((it) => {
      const imageMissing =
        (!it.image || it.image === FALLBACK_IMG) && !it._noPhoto;
      const metaMissing =
        it.priceTag == null ||
        typeof it.rating !== 'number' ||
        !it.lat ||
        !it.lng;
      return imageMissing || metaMissing;
    });

    if (!items.length || !needsHydration || hydratingRef.current) return;
    hydratingRef.current = true;

    const chunk = (arr, n) =>
      Array.from({ length: Math.ceil(arr.length / n) }, (_, i) =>
        arr.slice(i * n, i * n + n)
      );

    async function hydrateBatch(batch) {
      return Promise.all(
        batch.map(async (it) => {
          const detailsId = it.placeId || null;

          const readFromPlace = (place) => {
            const lat = place?.location?.latitude ?? place?.location?.lat ?? it.lat ?? null;
            const lng = place?.location?.longitude ?? place?.location?.lng ?? it.lng ?? null;
            const photoRef = place?.photos?.[0]?.name || null;

            const ratingNum = place?.rating != null ? Number(place.rating) : NaN;

            return {
              ...it,
              image: buildPhotoUrl(photoRef, lat, lng),
              _noPhoto: !photoRef && !lat && !lng ? true : false,
              rating: Number.isFinite(ratingNum)
                ? ratingNum
                : (Number.isFinite(Number(it.rating)) ? Number(it.rating) : null),
              priceTag: googlePriceToDollar(place?.priceLevel) ?? it.priceTag ?? null,
              lat,
              lng,
            };
          };

          if (!detailsId) return { ...it, _noDetails: true };
          const ck = keyPlace(detailsId);

          // 1) Try fresh cache
          const cachedFresh = readCache(ck);
          if (cachedFresh) return readFromPlace(cachedFresh);

          // 2) Fetch; on failure, stale fallback
          try {
            const res = await fetch(
              `/api/maps/place/${encodeURIComponent(detailsId)}`,
              { cache: 'no-store' }
            );
            if (!res.ok) {
              const cachedStale = readCache(ck, { allowStale: true });
              if (cachedStale) return readFromPlace(cachedStale);
              throw new Error(`Place details failed (${res.status})`);
            }
            const j = await res.json();
            const place = j?.place || j;
            writeCache(ck, place);
            return readFromPlace(place);
          } catch {
            const cachedStale = readCache(ck, { allowStale: true });
            if (cachedStale) return readFromPlace(cachedStale);
            return { ...it, _detailsError: true };
          }
        })
      );
    }

    (async () => {
      const batches = chunk(items, 6);
      let updated = items.slice();

      for (const part of batches) {
        if (abort) break;
        const hydrated = await hydrateBatch(part);

        // merge only when changed
        for (let i = 0; i < part.length; i++) {
          const idx = updated.findIndex((x) => x.id === part[i].id);
          if (idx >= 0 && !eqItem(updated[idx], hydrated[i])) {
            updated[idx] = hydrated[i];
          }
        }
        await new Promise((r) => setTimeout(r, 0)); // yield to UI
      }

      // compute distances once if missing
      const coords = updated.filter((u) => u.lat && u.lng);
      if (coords.length) {
        const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
        const center = {
          lat: avg(coords.map((c) => c.lat)),
          lng: avg(coords.map((c) => c.lng)),
        };
        updated = updated.map((u) =>
          typeof u.distanceMiles === 'number' || !u.lat || !u.lng
            ? u
            : {
                ...u,
                distanceMiles: haversineMiles(center, {
                  lat: u.lat,
                  lng: u.lng,
                }),
              }
        );
      }

      const changed =
        updated.length !== items.length ||
        updated.some((u, i) => !eqItem(u, items[i]));

      if (!abort && changed) setItems(updated);

      hydratingRef.current = false;
    })();

    return () => {
      abort = true;
    };
  }, [items, cityDecoded]);

  /* ---------- Client filtering (search + price/rating/distance) ---------- */

  const maxDistanceSelectedMiles = useMemo(() => {
    if (!filters.distance.length) return null;
    const nums = filters.distance
      .map((d) => {
        const m = d.match(/<\s*(\d+)\s*mi/i);
        return m ? parseInt(m[1], 10) : null;
      })
      .filter((n) => typeof n === 'number');
    return nums.length ? Math.max(...nums) : null;
  }, [filters.distance]);

  const selectedRatingBuckets = useMemo(
    () => new Set(filters.rating),
    [filters.rating]
  );
  const priceSelected = useMemo(() => new Set(filters.price), [filters.price]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      // Price: must match one of the selected $ buckets (if any)
      const matchesPrice =
        priceSelected.size === 0 ||
        (item.priceTag && priceSelected.has(item.priceTag));

      // Rating bucket union
      const bucket = bucketStars(item.rating);
      const matchesRating =
        selectedRatingBuckets.size === 0 ||
        (bucket != null && selectedRatingBuckets.has(bucket));

      // Distance: within largest selected threshold
      const matchesDistance =
        maxDistanceSelectedMiles == null ||
        (typeof item.distanceMiles === 'number' &&
          item.distanceMiles <= maxDistanceSelectedMiles);

      return matchesSearch && matchesPrice && matchesRating && matchesDistance;
    });
  }, [
    items,
    searchTerm,
    priceSelected,
    selectedRatingBuckets,
    maxDistanceSelectedMiles,
  ]);
      // Price: must match one of the selected $ buckets (if any)
      const matchesPrice =
        priceSelected.size === 0 ||
        (item.priceTag && priceSelected.has(item.priceTag));

      // Rating bucket union
      const bucket = bucketStars(item.rating);
      const matchesRating =
        selectedRatingBuckets.size === 0 ||
        (bucket != null && selectedRatingBuckets.has(bucket));

      // Distance: within largest selected threshold
      const matchesDistance =
        maxDistanceSelectedMiles == null ||
        (typeof item.distanceMiles === 'number' &&
          item.distanceMiles <= maxDistanceSelectedMiles);

      return matchesSearch && matchesPrice && matchesRating && matchesDistance;
    });
  }, [
    items,
    searchTerm,
    priceSelected,
    selectedRatingBuckets,
    maxDistanceSelectedMiles,
  ]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-screen">
        {/* Sidebar */}
        {/* Sidebar */}
        <div className="flex-[1] min-w-[180px] max-w-[300px] bg-white shadow-lg border-r border-gray-200 flex flex-col">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-blue-600" />
                <h2 className="text-md font-semibold text-gray-900">Filters</h2>
              </div>
              <button
                onClick={clearAllFilters}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear all
              </button>
            </div>


            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search restaurants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Price */}
            {/* Price */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <DollarSign className="w-4 h-4 mr-2 text-gray-600" />
                Price Range
              </h3>
              <div className="space-y-2">
                {['$', '$$', '$$$', '$$$$'].map((price) => (
                {['$', '$$', '$$$', '$$$$'].map((price) => (
                  <label
                    key={price}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.price.includes(price)}
                      onChange={() => handleFilterChange('price', price)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-gray-900">
                      {price}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Distance */}
            {/* Distance */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <MapPin className="w-4 h-4 mr-2 text-gray-600" />
                Distance
              </h3>
              <div className="space-y-2">
                {['< 5mi', '< 10mi', '< 15mi', '< 20mi'].map((distance) => (
                  <label
                    key={distance}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.distance.includes(distance)}
                      onChange={() => handleFilterChange('distance', distance)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-gray-900">
                      {distance}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Rating */}
            {/* Rating */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <Star className="w-4 h-4 mr-2 text-gray-600" />
                Rating
              </h3>
              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <label
                    key={rating}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.rating.includes(rating)}
                      onChange={() => handleFilterChange('rating', rating)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-1">
                      {[...Array(rating)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-3 h-3 fill-yellow-400 text-yellow-400"
                        />
                      ))}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Diet Restrictions (placeholder) */}
            {/* Diet Restrictions (placeholder) */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Diet Restrictions
              </h3>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Type restriction..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                <button className="flex items-center space-x-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200">
                  <Plus className="w-4 h-4" />
                  <span>Add restriction</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main */}
        {/* Main */}
        <div className="flex-[3] flex flex-col">
          <div className="bg-white border-b border-gray-200 px-6 py-4 relative">
            <button
              onClick={() => router.push(`/dashboard/${citySlug}`)}
              onClick={() => router.push(`/dashboard/${citySlug}`)}
              className="absolute left-6 top-1/2 -translate-y-1/2 text-lg font-bold"
              aria-label="Back"
              aria-label="Back"
            >
              &lt;
            </button>
            <h1 className="text-xl font-semibold text-gray-900 text-center">
              Restaurants {cityDecoded ? `in ${cityDecoded}` : ''}
              Restaurants {cityDecoded ? `in ${cityDecoded}` : ''}
            </h1>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {loading ? (
              <div className="text-center text-gray-500">Loading…</div>
            ) : err ? (
              <div className="text-center text-red-600">Error: {err}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200"
                  >
                    <div className="aspect-[4/3] bg-gray-200 overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        onError={(e) => {
                          // graceful fallback if photo URL fails
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-gray-900 flex-1">
                          {item.name}
                        </h3>
                        {item.priceTag && (
                          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full ml-2">
                            {item.priceTag}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center space-x-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-gray-700 font-medium">
                            {typeof item.rating === 'number'
                              ? item.rating.toFixed(1)
                              : '—'}
                          </span>
                        </div>
                        <div className="flex items-center text-gray-600">
                          <MapPin className="w-3 h-3 mr-1" />
                          <span
                            className="text-xs truncate max-w-[180px]"
                            title={item.address}
                          >
                            {item.address || '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {!filteredItems.length && (
                  <div className="col-span-full text-center text-gray-500">
                    No restaurants matched your filters.
                  </div>
                )}
              </div>
            )}
                ))}
                {!filteredItems.length && (
                  <div className="col-span-full text-center text-gray-500">
                    No restaurants matched your filters.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
}
