// src/app/dashboard/[destination]/language/page.js
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Montserrat } from 'next/font/google';
import {
  getDashboardWithCache,
  getLanguageWithCache,
} from '@/lib/cityDataCache';

const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '600'] });

/* ---- helpers ---- */
const dashKey = (city) =>
  `dashboard:${encodeURIComponent(String(city).toLowerCase())}`;

const toSlug = (s = '') =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/\((.*?)\)/g, '')   // remove (...) like "English (US)"
    .replace(/\s+/g, '-')        // spaces -> hyphens
    .replace(/[^a-z-]/g, '')     // strip non a-z/-
    .replace(/-+$/g, '');        // drop trailing hyphens (e.g., "english-")

// Names as seen in your cities data → slugs in LanguagePhrase docs
const NAME_TO_SLUG = {
  english: 'en',
  thai: 'th',
  french: 'fr',
  arabic: 'ar',
  mandarin: 'zh-m',
  'mandarin-chinese': 'zh-m',
  'taiwanese-mandarin': 'zh-m',
  malay: 'ms',
  turkish: 'tr',
  japanese: 'ja',
  korean: 'ko',
  cantonese: 'zh-c',
  'cantonese-chinese': 'zh-c',
  spanish: 'es',
  dutch: 'nl',
  italian: 'it',
  german: 'de',
  czech: 'cs',
  hindi: 'hi',
  tamil: 'ta',
  portuguese: 'pt',
  zulu: 'zu',
  hungarian: 'hu',
  vietnamese: 'vi',
  chinese: 'zh-m', // generic "Chinese" → prefer Mandarin
};

// Common alias codes/labels → slugs (prevents bad slugs like "us")
const ALIAS_TO_SLUG = {
  // English variants
  us: 'en',
  uk: 'en',
  'en-us': 'en',
  'en-uk': 'en',
  'english-us': 'en',
  'english-uk': 'en',

  // Chinese variants / country codes
  cn: 'zh-m',
  zh: 'zh-m',

  // Other frequent 2-letter country codes that show up
  jp: 'ja',
  kr: 'ko',

  // Regionalized language tags -> base
  'es-mx': 'es',
  'pt-br': 'pt',
  'pt-pt': 'pt',
};

const KNOWN_SLUGS = new Set([
  'en','th','fr','ar','zh-m','ms','tr','ja','ko','zh-c','es','nl','it','de','cs','hi','ta','pt','zu','hu','vi'
]);

/**
 * Normalize a dashboard-provided value (name/code/slug) into a DB slug.
 * - Accept ONLY known slugs
 * - Map names (e.g., "Mandarin Chinese") to DB slugs
 * - Map common aliases ("US", "en-US", "English (US)") to DB slugs
 */
const normalizeToDBSlug = (maybeNameOrSlug = '') => {
  const raw = String(maybeNameOrSlug || '').trim().toLowerCase();
  if (!raw) return '';

  // already a valid slug?
  if (KNOWN_SLUGS.has(raw)) return raw;

  // alias by raw (e.g., "us", "en-us", "cn")
  if (ALIAS_TO_SLUG[raw]) return ALIAS_TO_SLUG[raw];

  // normalize label to a key (e.g., "English (US)" -> "english")
  const key = toSlug(raw);

  // alias by normalized key (e.g., "english-us" -> "en")
  if (ALIAS_TO_SLUG[key]) return ALIAS_TO_SLUG[key];

  // name -> slug (e.g., "mandarin-chinese" -> "zh-m")
  if (NAME_TO_SLUG[key]) return NAME_TO_SLUG[key];

  return ''; // unknown -> let caller default
};

/** If the chosen slug is Chinese/generic, try both Mandarin and Cantonese */
const buildSlugCandidates = (slug) => {
  if (!slug) return [];
  if (slug === 'zh-m') return ['zh-m', 'zh-c'];
  if (slug === 'zh-c') return ['zh-c', 'zh-m'];
  return [slug];
};

export default function LanguagePage() {
  const router = useRouter();
  const { destination } = useParams(); // e.g. "San%20Diego"
  const city = useMemo(
    () =>
      (Array.isArray(destination) ? destination[0] : destination)
        ? decodeURIComponent(
            Array.isArray(destination) ? destination[0] : destination
          )
        : '',
    [destination]
  );

  const [slug, setSlug] = useState(''); // final DB slug like "en", "zh-m"
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  /* Resolve language from dashboard cache or live endpoint */
  useEffect(() => {
    let abort = false;

    async function resolveLanguage() {
      try {
        setError('');

        let languageField = null;

        // Try local dashboard cache first
        if (typeof window !== 'undefined' && city) {
          const raw = localStorage.getItem(dashKey(city));
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              const d = parsed?.data || {};
              languageField =
                d.slug ||                // if dashboard already stores a language slug/code
                d.language ||
                d.primaryLanguage ||
                d.officialLanguage ||
                d.spokenLanguage ||
                null;
            } catch { /* ignore parse errors */ }
          }
        }

        // Fallback to live dashboard API
        if (!languageField && city) {
          try {
            const dashboard = await getDashboardWithCache(city);
            languageField =
              dashboard?.slug ||
              dashboard?.language ||
              dashboard?.primaryLanguage ||
              dashboard?.officialLanguage ||
              dashboard?.spokenLanguage ||
              null;
          } catch { /* ignore */ }
        }

        const finalSlug = normalizeToDBSlug(languageField) || 'en'; // safe default
        if (!abort) setSlug(finalSlug);
      } catch {
        if (!abort) setSlug('en');
      }
    }

    resolveLanguage();
    return () => {
      abort = true;
    };
  }, [city]);

  /* Fetch phrases using resolved slug (with localStorage cache) */
  useEffect(() => {
    let abort = false;

    (async () => {
      try {
        setLoading(true);
        setError('');
        if (!slug) {
          setData(null);
          return;
        }

        // Try slug candidates in order (e.g., zh-m, then zh-c)
        const candidates = buildSlugCandidates(slug);
        let got = null;
        let lastErr = null;

        for (const s of candidates) {
          try {
            const json = await getLanguageWithCache(s, {
              revalidateMs: 24 * 60 * 60 * 1000,
            });
            if (json?.phrases && Object.keys(json.phrases).length) {
              got = json;
              break;
            }
          } catch (e) {
            lastErr = e;
            // continue to next candidate
          }
        }

        if (!got) {
          throw lastErr || new Error(`No language data for ${slug}`);
        }

        if (!abort) setData(got);
      } catch (err) {
        if (!abort) setError(err?.message || 'Failed to fetch data');
      } finally {
        if (!abort) setLoading(false);
      }
    })();

    return () => {
      abort = true;
    };
  }, [slug]);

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

  const niceNameFromSlug = (s = '') =>
    String(s)
      .split('-')
      .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
      .join(' ');

  const languageName = phrases.language || niceNameFromSlug(slug) || 'Language';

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

              {renderCategory('Essentials', phrases.essentials)}
              {renderCategory('Customs & Etiquette', phrases.customs)}
              {renderCategory('Transportation', phrases.transport)}
              {renderCategory('Accommodation', accommodations)}
              {renderCategory('Dining', phrases.dining)}
              {renderCategory('Shopping', phrases.shopping)}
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

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Montserrat } from 'next/font/google';

const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '600'] });

/* ---- helpers ---- */
const dashKey = (city) =>
  `dashboard:${encodeURIComponent(String(city).toLowerCase())}`;

const toSlug = (s = '') =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/\((.*?)\)/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z-]/g, '');

const LANG_ALIASES = {
  'mandarin-chinese': 'mandarin',
  'cantonese-chinese': 'cantonese',
  'taiwanese-mandarin': 'mandarin',
  'english-us': 'english',
  'english-uk': 'english',
};
const canonLangNameOrSlug = (name = '') => {
  const raw = toSlug(name);
  return LANG_ALIASES[raw] || name || 'English';
};

export default function LanguagePage() {
  const router = useRouter();
  const { destination } = useParams(); // e.g. "San%20Diego"
  const city = useMemo(
    () =>
      (Array.isArray(destination) ? destination[0] : destination)
        ? decodeURIComponent(
            Array.isArray(destination) ? destination[0] : destination
          )
        : '',
    [destination]
  );

  const [langKey, setLangKey] = useState(''); // can be "Thai" or "th"
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  /* Resolve language from dashboard cache or live endpoint */
  useEffect(() => {
    let abort = false;

    async function resolveLanguage() {
      try {
        setError('');

        let languageName = null;

        // Try local dashboard cache first
        if (typeof window !== 'undefined' && city) {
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
            cache: 'no-store',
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

        const finalKey = canonLangNameOrSlug(languageName || 'English');
        if (!abort) setLangKey(finalKey);
      } catch (e) {
        if (!abort) setLangKey('English');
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
        setError('');
        if (!langKey) {
          setData(null);
          return;
        }

        const res = await fetch(
          `/api/language/${encodeURIComponent(langKey)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) throw new Error(`Failed to fetch data (${res.status})`);
        const json = await res.json();
        if (!abort) setData(json);
      } catch (err) {
        if (!abort) setError(err?.message || 'Failed to fetch data');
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
  const languageName = data?.language || langKey || 'Language';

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

              {renderCategory('Essentials', phrases.essentials)}
              {renderCategory('Customs & Etiquette', phrases.customs)}
              {renderCategory('Transportation', phrases.transport)}
              {renderCategory('Accommodation', accommodations)}
              {renderCategory('Dining', phrases.dining)}
              {renderCategory('Shopping', phrases.shopping)}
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
