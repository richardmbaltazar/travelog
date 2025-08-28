'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Filter,
  MapPin,
  Star,
  DollarSign,
  Plus,
  Check,
  Loader2,
} from 'lucide-react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getIdToken } from '@/utils/getIdToken';

/* ---------- helpers: slug ----------- */
const safeDecodeSlug = (s = '') => {
  try {
    let prev = String(s);
    let cur = decodeURIComponent(prev);
    while (cur !== prev) {
      prev = cur;
      cur = decodeURIComponent(cur);
    }
    return cur;
  } catch {
    return String(s);
  }
};

/* ---------- tiny cache for details ---------- */
const ONE_DAY = 24 * 60 * 60 * 1000;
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

/* ---------- price + misc helpers ---------- */
const googlePriceToDollar = (v) => {
  if (!v && v !== 0) return '$';
  if (typeof v === 'string') {
    const s = v.toUpperCase();
    if (s.includes('VERY') && s.includes('EXPENSIVE')) return '$$$$';
    if (s.includes('EXPENSIVE')) return '$$$';
    if (s.includes('MODERATE')) return '$$';
    if (s.includes('INEXPENSIVE') || s.includes('CHEAP') || s.includes('FREE'))
      return '$';
    return '$';
  }
  if (typeof v === 'number') {
    if (v <= 1) return '$';
    if (v === 2) return '$$';
    if (v === 3) return '$$$';
    if (v >= 4) return '$$$$';
  }
  return '$';
};

const FALLBACK_IMG =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/512px-No_image_available.svg.png';

const buildPhotoUrl = (photoName) =>
  photoName ? `/api/maps/img/${encodeURIComponent(photoName)}` : FALLBACK_IMG;

const metersToMiles = (m) => (typeof m === 'number' ? m / 1609.344 : null);
const bucketStars = (r) =>
  typeof r !== 'number'
    ? null
    : r >= 5
      ? 5
      : r >= 4
        ? 4
        : r >= 3
          ? 3
          : r >= 2
            ? 2
            : 1;

/* ---------- exclude types ---------- */
const EXCLUDE_TYPES = new Set([
  'restaurant',
  'food',
  'cafe',
  'bar',
  'bakery',
  'meal_takeaway',
  'meal_delivery',
  'lodging',
  'campground',
  'rv_park',
]);
const hasExcludedType = (types) =>
  Array.isArray(types) &&
  types.some((t) => EXCLUDE_TYPES.has(String(t).toLowerCase()));

/* ---------- id utils ---------- */
const looksLikePlaceId = (v) =>
  typeof v === 'string' &&
  v.length >= 10 &&
  v.indexOf('|') === -1 &&
  /^[A-Za-z0-9_-]+$/.test(v);

const normalizePlaceId = (v) =>
  typeof v === 'string' ? v.replace(/^places\//, '') : v;

/** Extract a usable Google Place ID from a place object (or its photo). */
function derivePlaceIdFromPlace(p) {
  const a = p?.placeId || p?.id || p?.name;
  if (a && looksLikePlaceId(normalizePlaceId(a))) return normalizePlaceId(a);
  const photoName = p?.photos?.[0]?.name;
  if (typeof photoName === 'string') {
    const m = photoName.match(/^places\/([^/]+)/);
    if (m?.[1] && looksLikePlaceId(m[1])) return m[1];
  }
  return null;
}

/** Extract place id back from our proxied image URL `/api/maps/img/<encoded>` */
function derivePlaceIdFromImgUrl(url) {
  try {
    const prefix = '/api/maps/img/';
    const idx = url.indexOf(prefix);
    if (idx === -1) return null;
    const enc = url.slice(idx + prefix.length).split('?')[0];
    const decoded = decodeURIComponent(enc);
    const m = decoded.match(/^places\/([^/]+)/);
    if (m?.[1] && looksLikePlaceId(m[1])) return m[1];
  } catch {}
  return null;
}

/* ---------- unwrap + keying ---------- */
const asPlace = (x) => (x && x.place ? x.place : x);
const deriveKey = (pLike) => {
  const p = asPlace(pLike);
  return (
    p?.id ||
    p?.placeId ||
    p?.name ||
    `${p?.displayName?.text || p?.title || p?.name || ''}|${p?.formattedAddress || p?.shortFormattedAddress || p?.vicinity || ''}`
  );
};

/* ---------- token helper ---------- */
async function getTokenSafe() {
  try {
    const t = await getIdToken();
    return t || null;
  } catch {
    return null;
  }
}

/* ---------- component ---------- */
const ACTIVITY_QUERY = 'things to do';

export default function PlacesFilterApp() {
  const { destination } = useParams();
  const searchParams = useSearchParams();
  const tripId = searchParams.get('tripId') || '';

  const raw = Array.isArray(destination) ? destination[0] : (destination ?? '');
  const cityDecoded = useMemo(() => safeDecodeSlug(raw), [raw]);
  const citySlug = useMemo(
    () => encodeURIComponent(cityDecoded),
    [cityDecoded]
  );

  const [filters, setFilters] = useState({
    price: [],
    distance: [],
    rating: [],
  });
  const [searchTerm, setSearchTerm] = useState('');

  const [items, setItems] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [err, setErr] = useState('');

  const [plannerSet, setPlannerSet] = useState(new Set());
  const [addingMap, setAddingMap] = useState({});
  const [toast, setToast] = useState('');

  const loggedIdsRef = useRef(new Set());

  const scrollRef = useRef(null);
  const sentinelRef = useRef(null);
  const idsRef = useRef(new Set());
  const canLoadMoreRef = useRef(true);
  const fetchingRef = useRef(false);
  const emptyPagesRef = useRef(0);
  const queryKey = useMemo(
    () => `${cityDecoded}::${ACTIVITY_QUERY}`,
    [cityDecoded]
  );

  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  /* ---- load planner for this trip ---- */
  useEffect(() => {
    let abort = false;
    (async () => {
      if (!tripId) return;
      const token = await getTokenSafe();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      try {
        const r = await fetch('/api/trips', { headers, cache: 'no-store' });
        if (!r.ok) throw new Error(`Trips list failed (${r.status})`);
        const data = await r.json();
        const trips = Array.isArray(data) ? data : data?.trips || [];
        const trip = trips.find((t) => t._id === tripId || t.id === tripId);
        if (trip && !abort) {
          const ids = new Set(
            (trip.planner || []).map((p) => normalizePlaceId(p.placeId))
          );
          setPlannerSet(ids);
        }
      } catch (e) {
        console.warn('[Places] /api/trips error', e);
      }
    })();
    return () => {
      abort = true;
    };
  }, [tripId]);

  /* ---- map raw → card item ---- */
  const toItem = (pLike, existing) => {
    const p = asPlace(pLike);
    let placeId =
      derivePlaceIdFromPlace(p) ||
      derivePlaceIdFromImgUrl(existing?.image || '') ||
      null;

    const photoRef = p?.photos?.[0]?.name || null;
    const initialImage = photoRef ? buildPhotoUrl(photoRef) : FALLBACK_IMG;

    if (!placeId && photoRef) {
      placeId = derivePlaceIdFromImgUrl(buildPhotoUrl(photoRef)) || null;
    }
    placeId = placeId ? normalizePlaceId(placeId) : null;

    // NEW: derive a display price tag if we didn't have one
    const derivedPrice =
      existing?.priceTag ??
      googlePriceToDollar(
        p?.priceLevel ?? p?.priceRange ?? p?.price ?? p?.currentPrice ?? null
      );

    return {
      id: deriveKey(p),
      placeId,
      name: p?.displayName?.text || p?.title || p?.name || 'Unknown',
      address:
        p?.formattedAddress || p?.shortFormattedAddress || p?.vicinity || '',
      image: existing?.image || initialImage,
      rating:
        typeof p?.rating === 'number' ? p.rating : (existing?.rating ?? null),
      priceTag: derivedPrice,
      distanceMiles:
        typeof p?.distanceMeters === 'number'
          ? metersToMiles(p.distanceMeters)
          : (existing?.distanceMiles ?? null),
      lat:
        p?.location?.latLng?.latitude ??
        p?.location?.latitude ??
        existing?.lat ??
        null,
      lng:
        p?.location?.latLng?.longitude ??
        p?.location?.longitude ??
        existing?.lng ??
        null,
      types: Array.isArray(p?.types) ? p.types : existing?.types || [],
      _noDetails: existing?._noDetails || false,
      _detailsError: existing?._detailsError || false,
      _noPhoto: existing?._noPhoto || false,
    };
  };

  /* ---- backend fetch ---- */
  async function fetchPage() {
    const token = await getIdToken();
    const res = await fetch(
      `/api/maps/activities/${encodeURIComponent(cityDecoded)}`,
      {
        cache: 'no-store',
        headers: {
          activityType: ACTIVITY_QUERY,
          authorization: `Bearer ${token}`,
        },
      }
    );
    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = j?.message || j?.error || '';
      } catch {}
      throw new Error(
        `Activities request failed (${res.status})${detail ? `: ${detail}` : ''}`
      );
    }
    const data = await res.json();
    return Array.isArray(data?.places) ? data.places : [];
  }

  /* ---- load more ---- */
  const loadMore = async (isInitial = false) => {
    if (fetchingRef.current) return;
    if (!isInitial && !canLoadMoreRef.current) return;

    fetchingRef.current = true;
    setErr('');
    if (isInitial) setInitialLoading(true);
    else setLoadingMore(true);

    try {
      const rawPlaces = await fetchPage();
      if (rawPlaces.length === 0) {
        canLoadMoreRef.current = false;
      }

      let added = 0;
      const byId = new Map(items.map((it) => [it.id, it]));

      for (const raw of rawPlaces) {
        const p = asPlace(raw);
        if (!p) continue;
        if (hasExcludedType(p.types)) continue;

        const key = deriveKey(p);
        const existing = byId.get(key);
        const candidate = toItem(p, existing);

        if (!idsRef.current.has(key)) {
          idsRef.current.add(key);
          byId.set(key, candidate);
          added++;
        }
      }

      setItems([...byId.values()]);

      if (rawPlaces.length > 0 && added === 0) {
        emptyPagesRef.current += 1;
        if (emptyPagesRef.current < 3) {
          setTimeout(() => {
            if (canLoadMoreRef.current && !fetchingRef.current) loadMore(false);
          }, 0);
        } else {
          canLoadMoreRef.current = false;
        }
      } else if (added > 0) {
        emptyPagesRef.current = 0;
      }
    } catch (e) {
      setErr(e?.message || 'Failed to load places');
      console.warn('[Places] loadMore error', e);
    } finally {
      fetchingRef.current = false;
      setInitialLoading(false);
      setLoadingMore(false);
    }
  };

  /* ---- reset when query changes ---- */
  useEffect(() => {
    if (!cityDecoded) return;
    idsRef.current = new Set();
    canLoadMoreRef.current = true;
    emptyPagesRef.current = 0;
    setItems([]);
    setErr('');
    loadMore(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  /* ---- observers ---- */
  useEffect(() => {
    const root = scrollRef.current;
    const target = sentinelRef.current;
    if (!root || !target) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !initialLoading && !loadingMore) {
          loadMore(false);
        }
      },
      { root, rootMargin: '300px', threshold: 0 }
    );

    obs.observe(target);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLoading, loadingMore, queryKey]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handler = () => {
      if (initialLoading || loadingMore || !canLoadMoreRef.current) return;
      const nearBottom =
        el.scrollTop + el.clientHeight >= el.scrollHeight - 400;
      if (nearBottom) loadMore(false);
    };

    el.addEventListener('scroll', handler, { passive: true });
    return () => el.removeEventListener('scroll', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLoading, loadingMore, queryKey]);

  /* ---------- Add to planner ---------- */
  const addToPlanner = async (placeId) => {
    if (!tripId) {
      setToast('Missing trip — go back and Search again');
      return;
    }
    const pid = normalizePlaceId(placeId);
    if (!looksLikePlaceId(pid)) {
      setToast('Invalid place id');
      return;
    }
    const token = await getTokenSafe();
    if (!token) {
      setToast('Please sign in to save places');
      return;
    }
    if (plannerSet.has(pid)) {
      setToast('Already in this trip');
      return;
    }

    setAddingMap((m) => ({ ...m, [pid]: true }));
    try {
      const body = { tripId, placeId: pid };
      const res = await fetch('/api/trips/plan', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(payload?.message || `Failed to add (${res.status})`);

      const tripDoc = payload?.trip || payload;
      const newSet = new Set(
        (tripDoc?.planner || []).map((p) => normalizePlaceId(p.placeId))
      );
      setPlannerSet(newSet);
      setToast('Added to trip');
    } catch (e) {
      console.warn('[Places] addToPlanner error', e);
      setToast(e?.message || 'Error adding to trip');
    } finally {
      setAddingMap((m) => {
        const n = { ...m };
        delete n[pid];
        return n;
      });
      setTimeout(() => setToast(''), 1400);
    }
  };

  /* ---------- filters + search (FIX) ---------- */
  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    // distance tags like "< 5mi"
    const distanceThresholds = (filters.distance || [])
      .map((d) => {
        const m = String(d).match(/<\s*(\d+)/);
        return m ? parseFloat(m[1]) : null;
      })
      .filter((n) => typeof n === 'number' && !Number.isNaN(n));

    const hasDistanceFilter = distanceThresholds.length > 0;
    const priceSet = new Set(filters.price || []);
    const ratingMins = filters.rating || [];

    return (items || []).filter((it) => {
      // search
      if (term) {
        const nameOk = (it.name || '').toLowerCase().includes(term);
        const addrOk = (it.address || '').toLowerCase().includes(term);
        const typesOk =
          Array.isArray(it.types) &&
          it.types.some((t) => String(t).toLowerCase().includes(term));
        if (!(nameOk || addrOk || typesOk)) return false;
      }

      // price (exact match among selected)
      if (priceSet.size > 0 && !priceSet.has(it.priceTag || '$')) return false;

      // distance (matches if within ANY selected threshold)
      if (hasDistanceFilter) {
        const miles =
          typeof it.distanceMiles === 'number' ? it.distanceMiles : null;
        if (miles == null) return false;
        const within = distanceThresholds.some((th) => miles <= th);
        if (!within) return false;
      }

      // rating (treat each checkbox as "at least X★"; keep if matches ANY)
      if (ratingMins.length > 0) {
        const r = typeof it.rating === 'number' ? it.rating : null;
        if (r == null) return false;
        const ok = ratingMins.some((min) => r >= min);
        if (!ok) return false;
      }

      return true;
    });
  }, [items, filters, searchTerm]);

  /* ---------- UI ---------- */
  const handleFilterChange = (category, value) => {
    setFilters((prev) => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter((x) => x !== value)
        : [...prev[category], value],
    }));
  };
  const clearAllFilters = () =>
    setFilters({ price: [], distance: [], rating: [] });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-screen">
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
              <input
                type="text"
                placeholder="Search places..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Price */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <DollarSign className="w-4 h-4 mr-2 text-gray-600" />
                Price Range
              </h3>
              <div className="space-y-2">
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
                      {Array.from({ length: rating }).map((_, i) => (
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
          </div>
        </div>

        {/* Main */}
        <div className="flex-[3] flex flex-col">
          <div className="bg-white border-b border-gray-200 px-6 py-4 relative">
            {/* Back via Link, preserving tripId if present */}
            <div className="absolute left-6 top-1/2 -translate-y-1/2">
              <Link
                href={
                  tripId
                    ? `/dashboard/${citySlug}?tripId=${encodeURIComponent(tripId)}`
                    : `/dashboard/${citySlug}`
                }
                aria-label="Back"
                className="text-lg font-bold"
              >
                &lt;
              </Link>
            </div>
            <h1 className="text-xl font-semibold text-gray-900 text-center">
              Places {cityDecoded ? `in ${cityDecoded}` : ''}
            </h1>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6">
            {initialLoading ? (
              <div className="text-center text-gray-500">Loading…</div>
            ) : err ? (
              <div className="text-center text-red-600">Error: {err}</div>
            ) : (
              <>
                {toast && (
                  <div className="fixed bottom-4 right-4 bg-black text-white text-sm px-3 py-2 rounded-lg shadow-md">
                    {toast}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredItems.map((item) => {
                    const pid = normalizePlaceId(item.placeId);
                    const isAdded = pid && plannerSet.has(pid);
                    const isAdding = !!addingMap[pid];
                    const canAdd =
                      !!tripId &&
                      pid &&
                      looksLikePlaceId(pid) &&
                      !isAdded &&
                      !isAdding;

                    if (!loggedIdsRef.current.has(item.id + ':card')) {
                      let reason = 'ok';
                      if (!tripId) reason = 'missing tripId';
                      else if (!pid) reason = 'missing placeId';
                      else if (!looksLikePlaceId(pid))
                        reason = 'bad placeId format';
                      else if (isAdded) reason = 'already added';
                      else if (isAdding) reason = 'adding';

                      loggedIdsRef.current.add(item.id + ':card');
                    }

                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200"
                      >
                        <div className="aspect-[4/3] bg-gray-200 overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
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
                          <div className="flex items-center justify-between text-sm mb-3">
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

                          <div className="flex">
                            <button
                              onClick={() => addToPlanner(pid)}
                              disabled={!canAdd}
                              className={
                                'inline-flex items-center gap-2 text-xs px-3 py-2 rounded-lg border transition ' +
                                (isAdded
                                  ? 'bg-green-50 text-green-700 border-green-200 cursor-default'
                                  : isAdding
                                    ? 'text-blue-700 border-blue-200 bg-blue-50 cursor-wait'
                                    : canAdd
                                      ? 'text-blue-700 border-blue-200 hover:bg-blue-50'
                                      : 'text-gray-400 border-gray-200 cursor-not-allowed')
                              }
                              title={
                                !tripId
                                  ? 'No trip in URL — go back to Search to create one'
                                  : !pid
                                    ? 'Missing place id'
                                    : isAdded
                                      ? 'Already in this trip'
                                      : ''
                              }
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  In trip
                                </>
                              ) : isAdding ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Adding…
                                </>
                              ) : (
                                <>
                                  <Plus className="w-4 h-4" />
                                  Add to trip
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {!filteredItems.length && (
                    <div className="col-span-full text-center text-gray-500">
                      No places matched your filters.
                    </div>
                  )}
                </div>

                {/* Sentinel + status */}
                <div ref={sentinelRef} className="h-10" />
                <div className="mt-4 text-center text-sm text-gray-500">
                  {loadingMore
                    ? 'Loading more…'
                    : canLoadMoreRef.current
                      ? 'Scroll to load more'
                      : 'No more results'}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
