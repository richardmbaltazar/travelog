'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X, MapPin, Star, Clock, DollarSign, ExternalLink, Navigation,
  Train, Bus, Plane, Globe, ChevronRight,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

const API_BASE = '/api/maps/activities';

/* =========================
   Caching (localStorage)
   ========================= */
const ONE_DAY = 24 * 60 * 60 * 1000;
const keyTransitQ = (city, q) =>
  `maps:transport:${String(city).toLowerCase()}:q:${encodeURIComponent(q)}`;

const readCache = (key, { allowStale = false } = {}) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj?.fetchedAt) return null;
    if (!allowStale && Date.now() - obj.fetchedAt > ONE_DAY) return null;
    return obj.data;
  } catch { return null; }
};
const writeCache = (key, data) => {
  try { localStorage.setItem(key, JSON.stringify({ fetchedAt: Date.now(), data })); } catch {}
};

/* =========================
   Utils
   ========================= */
const safeDecode = (s = '') => {
  try {
    let prev = String(s), cur = decodeURIComponent(prev);
    while (cur !== prev) { prev = cur; cur = decodeURIComponent(prev); }
    return cur;
  } catch { return String(s); }
};

// unwrap common server shapes like {place:{...}}, {result:{...}}, {candidate:{...}}
const unwrap = (p) => (p?.place || p?.result || p?.candidate || p);

// price → '$'..'$$$$' | 'Free' | null
const normalizePrice = (v) => {
  if (v === 0 || String(v).toUpperCase().includes('FREE')) return 'Free';
  if (typeof v === 'number') {
    if (v <= 1) return '$';
    if (v === 2) return '$$';
    if (v === 3) return '$$$';
    if (v >= 4) return '$$$$';
  }
  const s = String(v || '').toUpperCase();
  if (!s) return null;
  if (s.includes('VERY') && s.includes('EXPENSIVE')) return '$$$$';
  if (s.includes('EXPENSIVE')) return '$$$';
  if (s.includes('MODERATE')) return '$$';
  if (s.includes('INEXPENSIVE') || s.includes('CHEAP')) return '$';
  if (s.includes('PRICE_LEVEL_FREE')) return 'Free';
  if (s.includes('PRICE_LEVEL_VERY_EXPENSIVE')) return '$$$$';
  if (s.includes('PRICE_LEVEL_EXPENSIVE')) return '$$$';
  if (s.includes('PRICE_LEVEL_MODERATE')) return '$$';
  if (s.includes('PRICE_LEVEL_INEXPENSIVE')) return '$';
  return null;
};

const photoUrl = (city, photoName, maxHeightPx = 800) =>
  `${API_BASE}/${encodeURIComponent(city)}?name=${encodeURIComponent(photoName)}&maxHeightPx=${maxHeightPx}`;

const gmapsLink = (name, address) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address || ''}`)}`;

// —— Parse anything the API might return into an array of *unwrapped* places
const extractPlaces = (data) => {
  if (!data) return [];
  const pools = [
    data.places,
    data.results,
    data.activities,
    data.data?.places,
    data.data?.results,
    data.places?.places,                 // some wrappers
    Array.isArray(data) ? data : null,
  ].filter(Boolean);

  let out = [];
  for (const pool of pools) {
    if (Array.isArray(pool)) out = out.concat(pool);
    else if (pool && typeof pool === 'object') out = out.concat(Object.values(pool));
  }

  if (!out.length && data.place) out.push(data.place);
  if (!out.length && data.result) out.push(data.result);

  // unwrap each row now
  return out.map(unwrap).filter(Boolean);
};

// De-dupe by id|name|address on unwrapped rows
const uniqPlaces = (arr) => {
  const seen = new Set();
  return arr.filter((raw) => {
    const p = unwrap(raw);
    const name = p?.displayName?.text || p?.displayName || p?.name || '';
    const address = p?.formattedAddress || p?.address || '';
    const key = (p?.id || p?.placeId || '') + '|' + name + '|' + address;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// Type from Google types → falls back to name/address search
const inferTypeFromTypes = (types = []) => {
  const t = (Array.isArray(types) ? types : []).map((x) => String(x).toLowerCase());
  if (t.includes('international_airport') || t.includes('airport')) return 'airport';
  if (t.includes('light_rail_station')) return 'metro';
  if (t.includes('subway_station')) return 'metro';
  if (t.includes('tram_station')) return 'metro';
  if (t.includes('train_station')) return 'metro';
  if (t.includes('transit_station') || t.includes('transit_depot')) return 'metro';
  if (t.includes('bus_station') || t.includes('bus_stop') || t.includes('park_and_ride')) return 'bus';
  if (t.includes('ferry_terminal')) return 'bus';
  if (t.includes('taxi_stand')) return 'bus';
  return null;
};
const guessType = (name = '', address = '', types = []) => {
  const fromTypes = inferTypeFromTypes(types);
  if (fromTypes) return fromTypes;
  const s = `${name} ${address}`.toLowerCase();
  if (/\b(airport|terminal|airline|shuttle)\b/i.test(s)) return 'airport';
  if (/\b(bus|coach|terminal|taxi|park\s*and\s*ride)\b/i.test(s)) return 'bus';
  if (/\b(train|rail|metro|subway|trolley|station|transit\s*center|light\s*rail)\b/i.test(s)) return 'metro';
  return 'metro';
};

const iconFor = (type) =>
  type === 'bus' ? <Bus className="w-5 h-5" /> :
  type === 'airport' ? <Plane className="w-5 h-5" /> :
  <Train className="w-5 h-5" />;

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

/* =========================
   Queries we fan-out
   ========================= */
const TRANSIT_QUERIES = [
  'transportation',
  'train station',
  'subway station',
  'metro station',
  'light rail station',
  'tram station',
  'bus station',
  'transit center',
  'airport',
  'ferry terminal',
];

/* =========================
   Page
   ========================= */
export default function TransportationPage() {
  const { destination } = useParams();
  const router = useRouter();

  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  const city = useMemo(
    () => safeDecode(Array.isArray(destination) ? destination[0] : destination || ''),
    [destination]
  );

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [items, setItems] = useState([]);

  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!city) return;

    const mapPlace = (raw, i) => {
      const p = unwrap(raw);
      const name =
        p?.displayName?.text || p?.displayName || p?.name || p?.shortName || 'Transit';
      const address = p?.formattedAddress || p?.address || '';
      const rating = Number.isFinite(+p?.rating) ? +p.rating : null;
      const reviews = p?.userRatingCount || p?.reviews || 0;
      const price = normalizePrice(p?.priceLevel);
      const types = Array.isArray(p?.types) ? p.types : [];
      const type = guessType(name, address, types);
      const photoName = p?.photos?.[0]?.name || p?.photos?.[0]?.photoName;
      const img = photoName ? photoUrl(city, photoName, 640) : null;

      return {
        id: p?.id || p?.placeId || `${name}|${address}|${i}`,
        name,
        address,
        rating,
        reviews,
        cost: price ?? '$', // your requested default
        type,
        hours:
          p?.regularOpeningHours?.openNow != null
            ? (p.regularOpeningHours.openNow ? 'Open now' : 'Closed now')
            : p?.openNow != null
              ? (p.openNow ? 'Open now' : 'Closed now')
              : 'Hours vary',
        services: defaultServices(type),
        amenities: defaultAmenities(type),
        mapUrl: p?.googleMapsUri || p?.mapUri || gmapsLink(name, address),
        websiteUrl: p?.websiteUri || p?.website || p?.googleMapsUri || gmapsLink(name, address),
        img,
      };
    };

    // 1) show any cached data immediately
    const cachedBuckets = TRANSIT_QUERIES
      .map(q => readCache(keyTransitQ(city, q)))
      .filter(Boolean);
    if (cachedBuckets.length && mountedRef.current) {
      const cachedMerged = uniqPlaces(cachedBuckets.flatMap(extractPlaces));
      setItems(cachedMerged.map(mapPlace));
    }

    setLoading(true);
    setErr('');

    // 2) fetch fresh across queries
    (async () => {
      try {
        const settled = await Promise.allSettled(
          TRANSIT_QUERIES.map(async (q) => {
            const ck = keyTransitQ(city, q);
            const fresh = readCache(ck);
            if (fresh) return fresh;

            const res = await fetch(`${API_BASE}/${encodeURIComponent(city)}`, {
              method: 'GET',
              headers: { Accept: 'application/json', activityType: q, detailed: 'true' },
              cache: 'no-store',
            });

            if (!res.ok) {
              const stale = readCache(ck, { allowStale: true });
              if (stale) return stale;
              const ctype = res.headers.get('content-type') || '';
              const msg = ctype.includes('application/json') ? (await res.json())?.message : await res.text();
              throw new Error(msg || `Request failed (${res.status})`);
            }

            const data = await res.json();
            writeCache(ck, data);
            return data;
          })
        );

        let datas = settled
          .filter(s => s.status === 'fulfilled' && s.value)
          .map(s => s.value);

        // 3) broad last-chance query if the fan-out yields nothing
        if (!datas.length || !datas.some(d => extractPlaces(d).length)) {
          const res = await fetch(`${API_BASE}/${encodeURIComponent(city)}`, {
            method: 'GET',
            headers: { Accept: 'application/json', activityType: 'transportation', detailed: 'true' },
            cache: 'no-store',
          });
          if (res.ok) datas = [await res.json()];
        }

        const merged = uniqPlaces(datas.flatMap(extractPlaces));
        if (mountedRef.current) setItems(merged.map(mapPlace));
      } catch (e) {
        if (mountedRef.current) setErr(String(e?.message || e));
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    })();
  }, [city]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Transit Information</h1>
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
      {/* Main */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {loading && (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="h-4 w-40 bg-gray-200 rounded mb-3" />
                <div className="h-3 w-64 bg-gray-200 rounded mb-4" />
                <div className="h-24 w-full bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        )}

        {!loading && err && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg whitespace-pre-wrap">
            {err}
          </div>
        )}

        {!loading && !err && items.length === 0 && (
          <div className="p-6 bg-white rounded-2xl border border-gray-100 text-gray-600">
            No transit results for <span className="font-semibold">{city}</span> yet.
          </div>
        )}

        {!loading && !err && items.length > 0 && (
          <div className="space-y-6">
            {items.map((station) => (
              <div key={station.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-300">
                {station.img && (
                  <img
                    src={station.img}
                    alt={station.name}
                    className="w-full h-48 object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                )}

                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className={`p-2 rounded-lg border ${colorFor(station.type)}`}>
                          {iconFor(station.type)}
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-gray-900">{station.name}</h2>
                          <div className="flex items-center space-x-1 text-gray-600 mt-1">
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm">{station.address}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 mb-3">
                        {station.rating ? (
                          <div className="flex items-center space-x-1 bg-yellow-50 px-3 py-1 rounded-full">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-semibold text-gray-900">{station.rating}</span>
                            <span className="text-gray-600 text-sm">({station.reviews})</span>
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
                      <div className="flex items-start space-x-2 text-sm mb-4">
                        <Clock className="w-4 h-4 text-gray-500 mt-0.5" />
                        <span className="text-gray-600">{station.hours}</span>
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 mb-3">Services</h3>
                          <div className="flex flex-wrap gap-2">
                            {station.services.map((s, idx) => (
                              <span key={idx} className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 mb-3">Amenities</h3>
                          <div className="flex flex-wrap gap-2">
                            {station.amenities.map((a, idx) => (
                              <span key={idx} className="px-3 py-1 bg-gray-50 text-gray-700 text-xs font-medium rounded-full border border-gray-200">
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
          </div>
        )}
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
          </div>
        )}

        <div className="mt-8 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">Need More Help?</h3>
              <p className="text-sm text-gray-600">Get real-time transit updates and route planning.</p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`transit in ${city}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`transit in ${city}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              <span className="font-medium">Get Directions</span>
              <ChevronRight className="w-4 h-4" />
            </a>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
}
