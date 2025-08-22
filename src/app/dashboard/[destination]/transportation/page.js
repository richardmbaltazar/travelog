"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";

const API_BASE = "/api/maps/activities";

// ————— utils —————
const safeDecode = (s = "") => {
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

const toDollar = (level) => {
  switch (String(level || "").toUpperCase()) {
    case "PRICE_LEVEL_FREE":
      return "Free";
    case "PRICE_LEVEL_INEXPENSIVE":
      return "$";
    case "PRICE_LEVEL_MODERATE":
      return "$$";
    case "PRICE_LEVEL_EXPENSIVE":
      return "$$$";
    case "PRICE_LEVEL_VERY_EXPENSIVE":
      return "$$$$";
    default:
      return "";
  }
};

const guessType = (name = "", address = "") => {
  const s = `${name} ${address}`;
  if (/\b(airport|shuttle|terminal|airline)s?\b/i.test(s)) return "airport";
  if (/\b(bus|coach|terminal)\b/i.test(s)) return "bus";
  if (/\b(train|rail|metro|subway|trolley|station|transit center)\b/i.test(s))
    return "metro";
  return "metro";
};

const iconFor = (type) =>
  type === "bus" ? (
    <Bus className="w-5 h-5" />
  ) : type === "airport" ? (
    <Plane className="w-5 h-5" />
  ) : (
    <Train className="w-5 h-5" />
  );

const colorFor = (type) =>
  type === "bus"
    ? "bg-green-100 text-green-700 border-green-200"
    : type === "airport"
      ? "bg-purple-100 text-purple-700 border-purple-200"
      : "bg-blue-100 text-blue-700 border-blue-200";

const defaultServices = (t) =>
  t === "bus"
    ? ["Local Routes", "Regional", "Express"]
    : t === "airport"
      ? ["Airport Shuttle", "Express", "Luggage"]
      : ["Subway/Metro", "Light Rail", "Express"];

const defaultAmenities = (t) =>
  t === "bus"
    ? ["24/7", "Security", "Ticket Booth", "Waiting Area"]
    : t === "airport"
      ? ["WiFi", "A/C", "Luggage Storage", "Tracking"]
      : ["WiFi", "Restrooms", "Accessibility", "Parking"];

const photoUrl = (city, photoName, maxHeightPx = 800) =>
  `${API_BASE}/${encodeURIComponent(city)}?name=${encodeURIComponent(photoName)}&maxHeightPx=${maxHeightPx}`;

const gmapsLink = (name, address) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address || ""}`)}`;

// extract an array of place-like objects from various API shapes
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
    if (Array.isArray(pool)) {
      out = out.concat(pool);
    } else if (pool && typeof pool === "object") {
      out = out.concat(Object.values(pool));
    }
  }

  // Single record fallbacks
  if (!out.length && data.place) out.push(data.place);
  if (!out.length && data.result) out.push(data.result);

  return out;
};

// De-dupe by id|name|address
const uniqPlaces = (arr) => {
  const seen = new Set();
  return arr.filter((p) => {
    const name = p?.displayName?.text || p?.displayName || p?.name || "";
    const address = p?.formattedAddress || p?.address || "";
    const key = (p?.id || p?.placeId || "") + "|" + name + "|" + address;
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
    const el = document.getElementById("global-loading");
    if (el) el.remove();
  }, []);

  const city = useMemo(
    () =>
      safeDecode(
        Array.isArray(destination) ? destination[0] : destination || "",
      ),
    [destination],
  );

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!city) return;

    (async () => {
      try {
        setLoading(true);
        setErr("");

        // activityType is "transportation"
        const res = await fetch(`${API_BASE}/${encodeURIComponent(city)}`, {
          method: "GET",
          headers: {
            Accept: "application/json",
            activityType: "transportation",
            detailed: "true", // ask server for the full list if it supports this
          },
          cache: "no-store",
        });

        if (!res.ok) {
          if (res.status === 404) {
            throw new Error(
              `Activities API route not found at ${API_BASE}/[city]. ` +
                `Make sure you have src/app${API_BASE}/[city]/route.(js|ts)`,
            );
          }
          const ctype = res.headers.get("content-type") || "";
          const msg = ctype.includes("application/json")
            ? (await res.json())?.message
            : await res.text();
          throw new Error(msg || `Request failed (${res.status})`);
        }

        const data = await res.json();

        // pull ALL places from whatever shape the API returns
        const rawPlaces = uniqPlaces(extractPlaces(data));

        // If the API returns mixed activity types, filter here just in case
        const places = rawPlaces.filter((p) => {
          const t = (p?.activityType || p?.type || "").toString().toLowerCase();
          // include if explicitly transportation OR if missing the field (assume our endpoint already filtered)
          return !t || t.includes("transportation");
        });

        const mapped = places.map((p, i) => {
          const name =
            p?.displayName?.text || p?.displayName || p?.name || "Transit";
          const address = p?.formattedAddress || p?.address || "";
          const rating = p?.rating ?? null;
          const reviews = p?.userRatingCount || p?.reviews || 0;
          const price = toDollar(p?.priceLevel);
          const type = guessType(name, address);
          const photoName = p?.photos?.[0]?.name || p?.photos?.[0]?.photoName;
          const img = photoName ? photoUrl(city, photoName, 640) : null;

          return {
            id: p?.id || p?.placeId || `${name}|${address}|${i}`,
            name,
            address,
            rating,
            reviews,
            cost: price || "$",
            type,
            hours:
              p?.regularOpeningHours?.openNow != null
                ? p.regularOpeningHours.openNow
                  ? "Open now"
                  : "Closed now"
                : p?.openNow != null
                  ? p.openNow
                    ? "Open now"
                    : "Closed now"
                  : "Hours vary",
            services: defaultServices(type),
            amenities: defaultAmenities(type),
            mapUrl: p?.googleMapsUri || p?.mapUri || gmapsLink(name, address),
            websiteUrl:
              p?.websiteUri ||
              p?.website ||
              p?.googleMapsUri ||
              gmapsLink(name, address),
            img,
          };
        });

        if (!cancelled) setItems(mapped);
      } catch (e) {
        if (!cancelled) setErr(String(e?.message || e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [city]);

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
        {loading && (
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

        {!loading && err && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg whitespace-pre-wrap">
            {err}
          </div>
        )}

        {!loading && !err && items.length === 0 && (
          <div className="p-6 bg-white rounded-2xl border border-gray-100 text-gray-600">
            No transit results for <span className="font-semibold">{city}</span>{" "}
            yet.
          </div>
        )}

        {!loading && !err && items.length > 0 && (
          <div className="space-y-6">
            {items.map((station) => (
              <div
                key={station.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-300"
              >
                {station.img && (
                  <img
                    src={station.img}
                    alt={station.name}
                    className="w-full h-48 object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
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
                        {station.rating ? (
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
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`transit in ${city}`)}`}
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
