"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Montserrat } from "next/font/google";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "600"] });

/* ---- helpers ---- */
const dashKey = (city) =>
  `dashboard:${encodeURIComponent(String(city).toLowerCase())}`;

const toSlug = (s = "") =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/\((.*?)\)/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z-]/g, "");

const LANG_ALIASES = {
  "mandarin-chinese": "mandarin",
  "cantonese-chinese": "cantonese",
  "taiwanese-mandarin": "mandarin",
  "english-us": "english",
  "english-uk": "english",
};
const canonLangNameOrSlug = (name = "") => {
  const raw = toSlug(name);
  return LANG_ALIASES[raw] || name || "English";
};

export default function LanguagePage() {
  const router = useRouter();
  const { destination } = useParams(); // e.g. "San%20Diego"
  const city = useMemo(
    () =>
      (Array.isArray(destination) ? destination[0] : destination)
        ? decodeURIComponent(
            Array.isArray(destination) ? destination[0] : destination,
          )
        : "",
    [destination],
  );

  const [langKey, setLangKey] = useState(""); // can be "Thai" or "th"
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById("global-loading");
    if (el) el.remove();
  }, []);

  /* Resolve language from dashboard cache or live endpoint */
  useEffect(() => {
    let abort = false;

    async function resolveLanguage() {
      try {
        setError("");

        let languageName = null;

        // Try local dashboard cache first
        if (typeof window !== "undefined" && city) {
          const raw = localStorage.getItem(dashKey(city));
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              const d = parsed?.data || {};
              languageName =
                d.language ||
                d.primaryLanguage ||
                d.officialLanguage ||
                d.spokenLanguage ||
                null;
            } catch {
              /* ignore parse errors */
            }
          }
        }

        // Fallback to live dashboard API
        if (!languageName && city) {
          const r = await fetch(`/api/dashboard/${encodeURIComponent(city)}`, {
            cache: "no-store",
          });
          if (r.ok) {
            const j = await r.json();
            languageName =
              j.language ||
              j.primaryLanguage ||
              j.officialLanguage ||
              j.spokenLanguage ||
              null;
          }
        }

        const finalKey = canonLangNameOrSlug(languageName || "English");
        if (!abort) setLangKey(finalKey);
      } catch (e) {
        if (!abort) setLangKey("English");
      }
    }

    resolveLanguage();
    return () => {
      abort = true;
    };
  }, [city]);

  /* Fetch phrases using resolved language key */
  useEffect(() => {
    let abort = false;

    (async () => {
      try {
        setLoading(true);
        setError("");
        if (!langKey) {
          setData(null);
          return;
        }

        const res = await fetch(
          `/api/language/${encodeURIComponent(langKey)}`,
          { cache: "no-store" },
        );
        if (!res.ok) throw new Error(`Failed to fetch data (${res.status})`);
        const json = await res.json();
        if (!abort) setData(json);
      } catch (err) {
        if (!abort) setError(err?.message || "Failed to fetch data");
      } finally {
        if (!abort) setLoading(false);
      }
    })();

    return () => {
      abort = true;
    };
  }, [langKey]);

  const renderCategory = (title, arr) => {
    const phrases = Array.isArray(arr) ? arr : [];
    if (!phrases.length) return null;
    return (
      <div className="mb-4">
        <h3 className="font-semibold mb-1">{title}</h3>
        <ul className="list-disc list-inside text-sm text-gray-800">
          {phrases.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </div>
    );
  };

  const phrases = data?.phrases ?? {};
  const accommodations = phrases.accommodations || phrases.accommodation;
  const languageName = data?.language || langKey || "Language";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
      <div
        className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
        bg-[url('/logo-blurredpng')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}
      >
        <div className="overflow-y-auto h-[430px] text-xs">
          {loading ? (
            <p className="text-sm text-center mt-20">Loading...</p>
          ) : error ? (
            <p className="text-sm text-red-500 text-center mt-20">{error}</p>
          ) : !data ? (
            <p className="text-sm text-center mt-20">
              Select a language to view phrases.
            </p>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="text-sm font-bold mb-1">
                  {languageName} Language Guide
                </h2>
                <p className="text-xs text-gray-600 mb-2">
                  Useful phrases for your trip.
                </p>
              </div>

              {renderCategory("Essentials", phrases.essentials)}
              {renderCategory("Customs & Etiquette", phrases.customs)}
              {renderCategory("Transportation", phrases.transport)}
              {renderCategory("Accommodation", accommodations)}
              {renderCategory("Dining", phrases.dining)}
              {renderCategory("Shopping", phrases.shopping)}
            </>
          )}
        </div>

        {/* Close -> go back to the previous page */}
        <button
          onClick={() => router.back()}
          className="absolute bottom-[-25px] right-2 text-md text-black hover:text-black"
        >
          Close
        </button>
      </div>
    </div>
  );
}
