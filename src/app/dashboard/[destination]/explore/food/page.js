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

/* ---------- helpers: slug + tiny cache ----------- */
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

/* ---------- price helpers ---------- */
const googlePriceToDollar = (v) => {
  if (!v && v !== 0) return null;
  if (typeof v === 'string') {
    const s = v.toUpperCase();
    if (s.includes('VERY') && s.includes('EXPENSIVE')) return '$$$$';
    if (s.includes('EXPENSIVE')) return '$$$';
    if (s.includes('MODERATE')) return '$$';
    if (s.includes('INEXPENSIVE') || s.includes('CHEAP') || s.includes('FREE'))
      return '$';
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

const normalizePlaceId = (v) =>
  typeof v === 'string' ? v.replace(/^places\//, '') : v;
const looksLikePlaceId = (v) =>
  typeof v === 'string' &&
  v.length >= 10 &&
  v.indexOf('|') === -1 &&
  /^[A-Za-z0-9_-]+$/.test(v);

/* ---------- derive placeId helpers ---------- */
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
const ACTIVITY_QUERY = 'restaurants';

export default function FoodFilterApp() {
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
    price: ['$$'],
    distance: [],
    rating: [],
    dietRestriction: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const handleFilterChange = (category, value) => {
    setFilters((prev) => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter((x) => x !== value)
        : [...prev[category], value],
    }));
  };
  const clearAllFilters = () =>
    setFilters({ price: [], distance: [], rating: [], dietRestriction: '' });

  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  const [items, setItems] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [err, setErr] = useState('');

  const [plannerSet, setPlannerSet] = useState(new Set());
  const [addingMap, setAddingMap] = useState({});
  const [toast, setToast] = useState('');

  const scrollRef = useRef(null);
  const sentinelRef = useRef(null);
  const idsRef = useRef(new Set());
  const canLoadMoreRef = useRef(true);
  const fetchingRef = useRef(false);
  const emptyPagesRef = useRef(0);
  const loggedCardsRef = useRef(new Set());

  /* ---------- load THIS trip's planner via /api/trips ---------- */
  useEffect(() => {
    let abort = false;
    (async () => {
      if (!tripId) {
        return;
      }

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
        console.warn('[Food] /api/trips error', e);
      }
    })();
    return () => {
      abort = true;
    };
  }, [tripId]);

  /* ---------- single paginated backend call ---------- */
  const queryKey = useMemo(
    () => `${cityDecoded}::${ACTIVITY_QUERY}`,
    [cityDecoded]
  );

  async function fetchPage() {
    const token = await getTokenSafe();
    const headers = {
      activityType: ACTIVITY_QUERY,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(
      `/api/maps/activities/${encodeURIComponent(cityDecoded)}`,
      { cache: 'no-store', headers }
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

  /* ---------- map raw → card item (derive strong placeId) ---------- */
  const toItem = (pa, existing) => {
    const p = pa?.place || pa;

    // derive placeId
    let placeId =
      derivePlaceIdFromPlace(p) ||
      derivePlaceIdFromImgUrl(existing?.image || '') ||
      null;
    const photoRef = p?.photos?.[0]?.name || null;
    const initialImage = photoRef ? buildPhotoUrl(photoRef) : FALLBACK_IMG;
    if (!placeId && photoRef) {
      placeId = derivePlaceIdFromImgUrl(initialImage) || null;
    }
    placeId = placeId ? normalizePlaceId(placeId) : null;

    const built = {
      id:
        p?.id ||
        p?.placeId ||
        p?.name ||
        `${p?.displayName?.text || p?.name || ''}|${p?.formattedAddress || p?.vicinity || ''}`,
      placeId,
      name: p?.displayName?.text || p?.name || 'Unknown',
      address: p?.formattedAddress || p?.vicinity || '',
      image: existing?.image || initialImage,
      rating:
        typeof p?.rating === 'number' ? p.rating : (existing?.rating ?? null),
      priceTag:
        googlePriceToDollar(p?.priceLevel) ?? existing?.priceTag ?? null,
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
      _noDetails: existing?._noDetails || false,
      _detailsError: existing?._detailsError || false,
      _noPhoto: existing?._noPhoto || false,
    };

    if (!loggedCardsRef.current.has(built.id)) {
      let reason = 'ok';
      if (!tripId) reason = 'missing tripId';
      else if (!built.placeId) reason = 'missing placeId';
      else if (!looksLikePlaceId(built.placeId)) reason = 'bad placeId format';

      loggedCardsRef.current.add(built.id);
    }
    return built;
  };

  /* ---------- load more pages ---------- */
  const loadMore = async (isInitial = false) => {
    if (fetchingRef.current) return;
    if (!isInitial && !canLoadMoreRef.current) return;

    fetchingRef.current = true;
    setErr('');
    if (isInitial) setInitialLoading(true);
    else setLoadingMore(true);

    try {
      const rawPlaces = await fetchPage();

      if (rawPlaces.length === 0) canLoadMoreRef.current = false;

      const byId = new Map(items.map((it) => [it.id, it]));
      let added = 0;

      for (const pa of rawPlaces) {
        const key =
          pa?.place?.id ||
          pa?.place?.placeId ||
          pa?.place?.name ||
          `${pa?.place?.displayName?.text || pa?.place?.name || ''}|${pa?.place?.formattedAddress || pa?.place?.vicinity || ''}`;

        const existing = byId.get(key) || null;
        const item = toItem(pa, existing);

        if (!idsRef.current.has(item.id)) {
          idsRef.current.add(item.id);
          byId.set(item.id, item);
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
      setErr(e?.message || 'Failed to load restaurants');
      console.warn('[Food] loadMore error', e);
    } finally {
      fetchingRef.current = false;
      setInitialLoading(false);
      setLoadingMore(false);
    }
  };

  /* initial/reset load */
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

  /* IntersectionObserver + scroll fallback */
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scroller = scrollRef.current;
    if (!sentinel || !scroller) return;

    const io = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !initialLoading && !loadingMore)
          loadMore(false);
      },
      { root: scroller, rootMargin: '300px 0px', threshold: 0 }
    );

    io.observe(sentinel);
    return () => io.disconnect();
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

  /* ---------- hydration (details) ---------- */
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
        !it.lng ||
        !it.placeId;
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
          let detailsId = normalizePlaceId(
            it.placeId || derivePlaceIdFromImgUrl(it.image || '') || ''
          );
          if (!looksLikePlaceId(detailsId)) {
            return { ...it, _noDetails: true };
          }

          const ck = keyPlace(detailsId);
          const cached = readCache(ck);
          const needImage = !it.image || it.image === FALLBACK_IMG;

          const readFromPlace = (place) => {
            const placeIdFixed = normalizePlaceId(
              place?.id || place?.placeId || place?.name || detailsId
            );
            const photoRef = place?.photos?.[0]?.name || null;
            const photoUrl =
              needImage && photoRef ? buildPhotoUrl(photoRef) : it.image;

            const updated = {
              ...it,
              placeId: placeIdFixed,
              name:
                place?.displayName?.text || place?.name || it.name || 'Unknown',
              address:
                place?.formattedAddress || place?.vicinity || it.address || '',
              image: photoRef ? photoUrl : it.image || FALLBACK_IMG,
              _noPhoto: photoRef ? false : it._noPhoto || true,
              rating:
                typeof place?.rating === 'number'
                  ? place.rating
                  : (it.rating ?? null),
              priceTag:
                googlePriceToDollar(place?.priceLevel) ?? it.priceTag ?? null,
              lat:
                place?.location?.latitude ??
                place?.location?.lat ??
                it.lat ??
                null,
              lng:
                place?.location?.longitude ??
                place?.location?.lng ??
                it.lng ??
                null,
            };

            return updated;
          };

          if (cached) return readFromPlace(cached);

          try {
            const res = await fetch(
              `/api/maps/place/${encodeURIComponent(detailsId)}`,
              { cache: 'no-store' }
            );

            if (!res.ok)
              throw new Error(`Place details failed (${res.status})`);
            const j = await res.json();
            const place = j?.place || j;
            writeCache(ck, place);
            return readFromPlace(place);
          } catch (e) {
            console.warn('[Food] details error', detailsId, e);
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
        for (let i = 0; i < part.length; i++) {
          const idx = updated.findIndex((x) => x.id === part[i].id);
          if (idx >= 0 && !eqItem(updated[idx], hydrated[i]))
            updated[idx] = hydrated[i];
        }
        await new Promise((r) => setTimeout(r, 0));
      }

      setItems(updated);
      hydratingRef.current = false;
    })();

    return () => {
      abort = true;
    };
  }, [items, cityDecoded]);

  /* ---------- Client filtering ---------- */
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
      const matchesSearch = (item.name || '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesPrice =
        priceSelected.size === 0 ||
        (item.priceTag && priceSelected.has(item.priceTag));
      const bucket = bucketStars(item.rating);
      const matchesRating =
        selectedRatingBuckets.size === 0 ||
        (bucket != null && selectedRatingBuckets.has(bucket));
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
      console.warn('[Food] addToPlanner error', e);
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

  /* ---------- UI ---------- */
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
                placeholder="Search restaurants..."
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

            {/* Trip context hint */}
            <div className="mt-2">
              <h3 className="text-sm font-semibold text-gray-900 mb-1">Trip</h3>
              <p className="text-xs text-gray-500">
                {tripId
                  ? 'Tap “Add to trip” on any restaurant to save it to your plan.'
                  : 'No trip found. Go back to Search to create one.'}
              </p>
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="flex-[3] flex flex-col">
          <div className="bg-white border-b border-gray-200 px-6 py-4 relative">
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
              Restaurants {cityDecoded ? `in ${cityDecoded}` : ''}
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
                    const pid = item.placeId
                      ? normalizePlaceId(item.placeId)
                      : null;
                    const isAdded = pid && plannerSet.has(pid);
                    const isAdding = !!addingMap[pid];
                    const canAdd =
                      !!tripId &&
                      pid &&
                      looksLikePlaceId(pid) &&
                      !isAdded &&
                      !isAdding;

                    // per-card log (once)
                    const cardKey = `${item.id}:logged`;
                    if (!loggedCardsRef.current.has(cardKey)) {
                      let reason = 'ok';
                      if (!tripId) reason = 'missing tripId';
                      else if (!pid) reason = 'missing placeId';
                      else if (!looksLikePlaceId(pid))
                        reason = 'bad placeId format';
                      else if (isAdded) reason = 'already added';
                      else if (isAdding) reason = 'adding';

                      loggedCardsRef.current.add(cardKey);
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
                </div>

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
