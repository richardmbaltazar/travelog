"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { Search, Filter, MapPin, Star, DollarSign } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { getIdToken } from "@/utils/getIdToken";

/* ---------- helpers: slug + tiny cache (places only, no tokens) ----------- */
const safeDecodeSlug = (s = "") => {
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
  `maps:activities:${city.toLowerCase()}:${priceLevel || "all"}:places`;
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

const googlePriceToDollar = (v) => {
  if (!v && v !== 0) return "$";
  if (typeof v === "string") {
    const s = v.toUpperCase();
    if (s.includes("VERY") && s.includes("EXPENSIVE")) return "$$$$";
    if (s.includes("EXPENSIVE")) return "$$$";
    if (s.includes("MODERATE")) return "$$";
    if (s.includes("INEXPENSIVE") || s.includes("CHEAP") || s.includes("FREE"))
      return "$";
    return "$";
  }
  if (typeof v === "number") {
    if (v <= 1) return "$";
    if (v === 2) return "$$";
    if (v === 3) return "$$$";
    if (v >= 4) return "$$$$";
  }
  return "$";
};

const FALLBACK_IMG =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/No_image_available.svg/512px-No_image_available.svg.png";

const buildPhotoUrl = (_city, photoName) =>
  photoName
    ? `/api/maps/photo?name=${encodeURIComponent(photoName)}&maxHeightPx=800`
    : FALLBACK_IMG;

const metersToMiles = (m) => (typeof m === "number" ? m / 1609.344 : null);
const haversineMiles = (a, b) => {
  if (!a || !b) return null;
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return metersToMiles(2 * R * Math.asin(Math.sqrt(h)));
};

const bucketStars = (r) =>
  typeof r !== "number"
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

const EXCLUDE_TYPES = new Set([
  "restaurant",
  "food",
  "cafe",
  "bar",
  "bakery",
  "meal_takeaway",
  "meal_delivery",
  "lodging",
  "campground",
  "rv_park",
]);
const hasExcludedType = (types) =>
  Array.isArray(types) &&
  types.some((t) => EXCLUDE_TYPES.has(String(t).toLowerCase()));

const ACTIVITY_QUERY = "things to do";

export default function PlacesFilterApp() {
  const router = useRouter();
  const { destination } = useParams();

  const raw = Array.isArray(destination) ? destination[0] : (destination ?? "");
  const cityDecoded = useMemo(() => safeDecodeSlug(raw), [raw]);
  const citySlug = useMemo(
    () => encodeURIComponent(cityDecoded),
    [cityDecoded],
  );

  const [filters, setFilters] = useState({
    price: [],
    distance: [],
    rating: [],
  });
  const [searchTerm, setSearchTerm] = useState("");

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

  // Networking state
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Pagination state (tokens NEVER cached)
  const [nextToken, setNextToken] = useState("None");
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef(null);

  useEffect(() => {
    const el = document.getElementById("global-loading");
    if (el) el.remove();
  }, []);

  // ---------- Initial fetch (always hit network to get a fresh token) ----------
  useEffect(() => {
    if (!cityDecoded) return;
    let abort = false;

    (async () => {
      setLoading(true);
      setErr("");

      // optional: read cached places to render something fast
      const cacheKey = keyActivities(cityDecoded, "all");
      const cached = readCache(cacheKey);
      const cachedPlaces = Array.isArray(cached?.places)
        ? cached.places
        : Array.isArray(cached)
          ? cached
          : [];

      try {
        const res = await fetch(
          `/api/maps/activities/${encodeURIComponent(cityDecoded)}`,
          {
            cache: "no-store",
            headers: {
              activityType: ACTIVITY_QUERY,
              authorization: (await getIdToken()) || "",
            },
          },
        );
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(
            j?.message || `Activities request failed (${res.status})`,
          );
        }
        const data = await res.json();
        const places =
          Array.isArray(data?.places) && data.places.length
            ? data.places
            : cachedPlaces;
        const next = data?.nextPageToken ?? "None";
        const serverHasMore = Boolean(
          data?.hasMore ?? (next && next !== "None"),
        );

        // normalize -> byId
        const normalized = (Array.isArray(places) ? places : []).map((p) =>
          p && p.place
            ? { ...p.place, placeId: p.placeId || p.place.id || p.id }
            : p,
        );
        const byId = new Map();
        for (const p of normalized) {
          if (hasExcludedType(p?.types)) continue;
          const id =
            p.placeId ||
            p.id ||
            `${p.displayName?.text || p.name || ""}|${p.formattedAddress || p.vicinity || ""}`;
          const photoRef = p?.photos?.[0]?.name || null;
          const initialImage = photoRef
            ? buildPhotoUrl(cityDecoded, photoRef)
            : FALLBACK_IMG;

          byId.set(id, {
            id,
            placeId: p.placeId || p.id || null,
            name: p.displayName?.text || p.name || "Unknown",
            address: p.formattedAddress || p.vicinity || "",
            image: initialImage,
            rating: typeof p.rating === "number" ? p.rating : null,
            priceTag: googlePriceToDollar(p.priceLevel) ?? "$",
            distanceMiles:
              typeof p.distanceMeters === "number"
                ? metersToMiles(p.distanceMeters)
                : null,
            lat: p.location?.latLng?.latitude ?? p.location?.latitude ?? null,
            lng: p.location?.latLng?.longitude ?? p.location?.longitude ?? null,
            types: Array.isArray(p.types) ? p.types : [],
            _noDetails: false,
            _detailsError: false,
            _noPhoto: !photoRef,
          });
        }

        if (abort) return;

        setItems([...byId.values()]);
        setNextToken(next);
        setHasMore(serverHasMore);
        setLoading(false);

        // cache ONLY places (never token)
        try {
          writeCache(cacheKey, { places: Array.from(byId.values()) });
        } catch {}
      } catch (e) {
        if (abort) return;
        // If network fails, fall back to cached places (if any)
        if (cachedPlaces.length) {
          const normalized = cachedPlaces.map((p) =>
            p && p.place
              ? { ...p.place, placeId: p.placeId || p.place.id || p.id }
              : p,
          );
          const byId = new Map();
          for (const p of normalized) {
            if (hasExcludedType(p?.types)) continue;
            const id =
              p.placeId ||
              p.id ||
              `${p.displayName?.text || p.name || ""}|${p.formattedAddress || p.vicinity || ""}`;
            const photoRef = p?.photos?.[0]?.name || null;
            const initialImage = photoRef
              ? buildPhotoUrl(cityDecoded, photoRef)
              : FALLBACK_IMG;
            byId.set(id, {
              id,
              placeId: p.placeId || p.id || null,
              name: p.displayName?.text || p.name || "Unknown",
              address: p.formattedAddress || p.vicinity || "",
              image: initialImage,
              rating: typeof p.rating === "number" ? p.rating : null,
              priceTag: googlePriceToDollar(p.priceLevel) ?? "$",
              distanceMiles: null,
              lat: p.location?.latLng?.latitude ?? p.location?.latitude ?? null,
              lng:
                p.location?.latLng?.longitude ?? p.location?.longitude ?? null,
              types: Array.isArray(p.types) ? p.types : [],
              _noDetails: false,
              _detailsError: false,
              _noPhoto: !photoRef,
            });
          }
          setItems([...byId.values()]);
          setNextToken("None"); // unknown
          setHasMore(false); // unknown
          setErr("");
          setLoading(false);
        } else {
          setErr(e?.message || "Failed to load places");
          setLoading(false);
        }
      }
    })();

    return () => {
      abort = true;
    };
  }, [cityDecoded]);

  // ---------- Hydration (unchanged) ----------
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
        typeof it.rating !== "number" ||
        !it.lat ||
        !it.lng ||
        !Array.isArray(it.types);
      return imageMissing || metaMissing;
    });

    if (!items.length || !needsHydration || hydratingRef.current) return;
    hydratingRef.current = true;

    const chunk = (arr, n) =>
      Array.from({ length: Math.ceil(arr.length / n) }, (_, i) =>
        arr.slice(i * n, i * n + n),
      );

    async function hydrateBatch(batch) {
      return Promise.all(
        batch.map(async (it) => {
          const detailsId = it.placeId || it.id || null;
          const needImage = !it.image || it.image === FALLBACK_IMG;

          const readFromPlace = (place) => {
            const photoRef = place?.photos?.[0]?.name || null;
            const photoUrl =
              needImage && photoRef
                ? buildPhotoUrl(cityDecoded, photoRef)
                : it.image;
            const types = Array.isArray(place?.types)
              ? place.types
              : it.types || [];
            const excluded = hasExcludedType(types);
            return {
              ...it,
              image: photoRef ? photoUrl : it.image || FALLBACK_IMG,
              _noPhoto: photoRef ? false : it._noPhoto || true,
              rating:
                typeof place?.rating === "number"
                  ? place.rating
                  : (it.rating ?? null),
              priceTag:
                googlePriceToDollar(place?.priceLevel) ?? it.priceTag ?? "$",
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
              types,
              _excluded: excluded || it._excluded || false,
            };
          };

          if (!detailsId) return { ...it, _noDetails: true };

          const ck = keyPlace(detailsId);
          const cached = readCache(ck);
          if (cached) return readFromPlace(cached);

          try {
            const res = await fetch(
              `/api/maps/place/${encodeURIComponent(detailsId)}`,
              { cache: "no-store" },
            );
            if (!res.ok)
              throw new Error(`Place details failed (${res.status})`);
            const j = await res.json();
            const place = j?.place || j;
            writeCache(ck, place);
            return readFromPlace(place);
          } catch {
            return { ...it, _detailsError: true };
          }
        }),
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
          if (idx >= 0 && !eqItem(updated[idx], hydrated[i])) {
            updated[idx] = hydrated[i];
          }
        }
        await new Promise((r) => setTimeout(r, 0));
      }

      updated = updated.filter(
        (u) => !u._excluded && !hasExcludedType(u.types),
      );

      const coords = updated.filter((u) => u.lat && u.lng);
      if (coords.length) {
        const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
        const center = {
          lat: avg(coords.map((c) => c.lat)),
          lng: avg(coords.map((c) => c.lng)),
        };
        updated = updated.map((u) =>
          typeof u.distanceMiles === "number" || !u.lat || !u.lng
            ? u
            : {
                ...u,
                distanceMiles: haversineMiles(center, {
                  lat: u.lat,
                  lng: u.lng,
                }),
              },
        );
      }

      if (!abort) setItems(updated);
      hydratingRef.current = false;
    })();

    return () => {
      abort = true;
    };
  }, [items, cityDecoded]);

  // ---------- Filtering (unchanged) ----------
  const maxDistanceSelectedMiles = useMemo(() => {
    if (!filters.distance.length) return null;
    const nums = filters.distance
      .map((d) => {
        const m = d.match(/<\s*(\d+)\s*mi/i);
        return m ? parseInt(m[1], 10) : null;
      })
      .filter((n) => typeof n === "number");
    return nums.length ? Math.max(...nums) : null;
  }, [filters.distance]);

  const selectedRatingBuckets = useMemo(
    () => new Set(filters.rating),
    [filters.rating],
  );
  const priceSelected = useMemo(() => new Set(filters.price), [filters.price]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (hasExcludedType(item.types)) return false;
      const matchesSearch = item.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const tag = item.priceTag || "$";
      const matchesPrice = priceSelected.size === 0 || priceSelected.has(tag);
      const bucket = bucketStars(item.rating);
      const matchesRating =
        selectedRatingBuckets.size === 0 ||
        (bucket != null && selectedRatingBuckets.has(bucket));
      const matchesDistance =
        maxDistanceSelectedMiles == null ||
        (typeof item.distanceMiles === "number" &&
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

  // ---------- Infinite scroll: load more ----------
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || !cityDecoded) return;
    setIsLoadingMore(true);
    try {
      const res = await fetch(
        `/api/maps/activities/${encodeURIComponent(cityDecoded)}?page=next`,
        {
          cache: "no-store",
          headers: {
            activityType: ACTIVITY_QUERY,
            authorization: (await getIdToken()) || "",
          },
        },
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(
          j?.message || `Activities request failed (${res.status})`,
        );
      }
      const data = await res.json();
      const newPlaces = Array.isArray(data?.places) ? data.places : [];
      const newNext = data?.nextPageToken ?? "None";
      const serverHasMore = Boolean(
        data?.hasMore ?? (newNext && newNext !== "None"),
      );

      const normalized = newPlaces.map((p) =>
        p && p.place
          ? { ...p.place, placeId: p.placeId || p.place?.id || p.id }
          : p,
      );

      const byId = new Map(items.map((i) => [i.id, i]));
      for (const p of normalized) {
        if (hasExcludedType(p?.types)) continue;
        const id =
          p.placeId ||
          p.id ||
          `${p.displayName?.text || p.name || ""}|${p.formattedAddress || p.vicinity || ""}`;
        const existing = byId.get(id);
        const photoRef = p?.photos?.[0]?.name || null;
        const initialImage = photoRef
          ? buildPhotoUrl(cityDecoded, photoRef)
          : FALLBACK_IMG;

        byId.set(id, {
          id,
          placeId: p.placeId || p.id || null,
          name: p.displayName?.text || p.name || "Unknown",
          address: p.formattedAddress || p.vicinity || "",
          image: existing?.image || initialImage,
          rating:
            typeof p.rating === "number"
              ? p.rating
              : (existing?.rating ?? null),
          priceTag:
            googlePriceToDollar(p.priceLevel) ?? existing?.priceTag ?? "$",
          distanceMiles: existing?.distanceMiles ?? null,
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
          types: Array.isArray(p.types) ? p.types : existing?.types || [],
          _noDetails: existing?._noDetails || false,
          _detailsError: existing?._detailsError || false,
          _noPhoto: existing?._noPhoto || false,
        });
      }

      setItems(Array.from(byId.values()));
      setNextToken(newNext);
      setHasMore(serverHasMore);
    } catch (e) {
      setErr(e?.message || "Failed to load more places");
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, cityDecoded, items]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    const el = sentinelRef.current;

    const obs = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting) {
          if (hasMore && !isLoadingMore && !loading && !err) {
            loadMore();
          }
        }
      },
      { root: null, rootMargin: "1200px", threshold: 0 },
    );

    obs.observe(el);
    return () => obs.unobserve(el);
  }, [hasMore, isLoadingMore, loading, err, loadMore]);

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
                {["$", "$$", "$$$", "$$$$"].map((price) => (
                  <label
                    key={price}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.price.includes(price)}
                      onChange={() => handleFilterChange("price", price)}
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
                {["< 5mi", "< 10mi", "< 15mi", "< 20mi"].map((distance) => (
                  <label
                    key={distance}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.distance.includes(distance)}
                      onChange={() => handleFilterChange("distance", distance)}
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
                      onChange={() => handleFilterChange("rating", rating)}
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
          </div>
        </div>

        {/* Main */}
        <div className="flex-[3] flex flex-col">
          <div className="bg-white border-b border-gray-200 px-6 py-4 relative">
            <button
              onClick={() => router.push(`/dashboard/${citySlug}`)}
              className="absolute left-6 top-1/2 -translate-y-1/2 text-lg font-bold"
              aria-label="Back"
            >
              &lt;
            </button>
            <h1 className="text-xl font-semibold text-gray-900 text-center">
              Places {cityDecoded ? `in ${cityDecoded}` : ""}
            </h1>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {loading ? (
              <div className="text-center text-gray-500">Loading…</div>
            ) : err ? (
              <div className="text-center text-red-600">Error: {err}</div>
            ) : (
              <>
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
                              {typeof item.rating === "number"
                                ? item.rating.toFixed(1)
                                : "—"}
                            </span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <MapPin className="w-3 h-3 mr-1" />
                            <span
                              className="text-xs truncate max-w-[180px]"
                              title={item.address}
                            >
                              {item.address || "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {!filteredItems.length && (
                    <div className="col-span-full text-center text-gray-500">
                      No places matched your filters.
                    </div>
                  )}

                  {isLoadingMore && filteredItems.length > 0 && (
                    <div className="col-span-full text-center text-gray-500">
                      Loading more…
                    </div>
                  )}
                  {!hasMore && !loading && filteredItems.length > 0 && (
                    <div className="col-span-full text-center text-gray-400">
                      No more results
                    </div>
                  )}
                </div>

                <div ref={sentinelRef} className="h-1" />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
