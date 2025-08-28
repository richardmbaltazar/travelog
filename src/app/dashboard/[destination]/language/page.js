'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Montserrat } from 'next/font/google';
import { getDashboardWithCache } from '@/lib/cityDataCache';

const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '600'] });

// English reference phrases (same order as foreign lists)
const ENGLISH_REFERENCE = {
  essentials: [
    ' I need help',
    'Call the police/ambulance!',
    'Hello.',
    'Thank you.',
    'Excuse me.',
    'Sorry.',
    'Where is the bathroom?',
    'Do you speak English',
    "I don't understand.",
    'Can you repeat?',
  ],
  customs: [
    "I'm here on vacation.",
    'Where is visa/passport control?',
    'I have nothing to declare.',
  ],
  transport: [
    'Where is the taxi/bus/train station?',
    'Is this the correct bus/train for [destination]?',
    'How do I get to [destination]?',
  ],
  accommodations: [
    'I have a reservation under [name].',
    'What time is check-in/check-out?',
    'Are there any rooms available?',
  ],
  dining: [
    'Can I see the menu?',
    "I'd like to order [X].",
    'I have a food allergy to [X].',
    'Can I have the check please?',
  ],
  shopping: [
    'How much does this cost?',
    'Do you accept credit cards?',
    'Where is the ATM?',
  ],
};

/* ---------- helpers ---------- */
const dashKey = (city) =>
  `dashboard:${encodeURIComponent(String(city).toLowerCase())}`;

const toSlug = (s = '') =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/\((.*?)\)/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z-]/g, '')
    .replace(/-+$/g, '');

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
  chinese: 'zh-m',
};

const ALIAS_TO_SLUG = {
  us: 'en',
  uk: 'en',
  'en-us': 'en',
  'en-uk': 'en',
  'english-us': 'en',
  'english-uk': 'en',
  cn: 'zh-m',
  zh: 'zh-m',
  jp: 'ja',
  kr: 'ko',
  'es-mx': 'es',
  'pt-br': 'pt',
  'pt-pt': 'pt',
};

const KNOWN_SLUGS = new Set([
  'en',
  'th',
  'fr',
  'ar',
  'zh-m',
  'ms',
  'tr',
  'ja',
  'ko',
  'zh-c',
  'es',
  'nl',
  'it',
  'de',
  'cs',
  'hi',
  'ta',
  'pt',
  'zu',
  'hu',
  'vi',
]);

const normalizeToDBSlug = (maybeNameOrSlug = '') => {
  const raw = String(maybeNameOrSlug || '')
    .trim()
    .toLowerCase();
  if (!raw) return '';
  if (KNOWN_SLUGS.has(raw)) return raw;
  if (ALIAS_TO_SLUG[raw]) return ALIAS_TO_SLUG[raw];
  const key = toSlug(raw);
  if (ALIAS_TO_SLUG[key]) return ALIAS_TO_SLUG[key];
  if (NAME_TO_SLUG[key]) return NAME_TO_SLUG[key];
  return '';
};

const buildSlugCandidates = (slug) => {
  if (!slug) return [];
  if (slug === 'zh-m') return ['zh-m', 'zh-c'];
  if (slug === 'zh-c') return ['zh-c', 'zh-m'];
  return [slug];
};

const niceNameFromSlug = (s = '') =>
  String(s)
    .split('-')
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .join(' ');

/* ---------- page ---------- */
export default function LanguagePage() {
  const { destination } = useParams();
  const searchParams = useSearchParams();
  const tripId = searchParams.get('tripId') || '';

  const city = useMemo(
    () =>
      (Array.isArray(destination) ? destination[0] : destination)
        ? decodeURIComponent(
            Array.isArray(destination) ? destination[0] : destination
          )
        : '',
    [destination]
  );

  const [slug, setSlug] = useState('');
  const [data, setData] = useState(null); // { phrases: {...} }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // kill stray loader
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  // resolve language slug
  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        setError('');
        let languageField = null;

        if (typeof window !== 'undefined' && city) {
          const raw = localStorage.getItem(dashKey(city));
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              const d = parsed?.data || {};
              languageField =
                d.slug ||
                d.language ||
                d.primaryLanguage ||
                d.officialLanguage ||
                d.spokenLanguage ||
                null;
            } catch {}
          }
        }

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
          } catch {}
        }

        const finalSlug = normalizeToDBSlug(languageField) || 'en';
        if (!abort) setSlug(finalSlug);
      } catch {
        if (!abort) setSlug('en');
      }
    })();
    return () => {
      abort = true;
    };
  }, [city]);

  // fetch phrases (prefer cached dashboard phrases)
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

        const candidates = buildSlugCandidates(slug);
        let got = null;
        let lastErr = null;

        try {
          const dash = await getDashboardWithCache(city);
          const pool = Array.isArray(dash?.languagePhrases)
            ? dash.languagePhrases
            : [];
          for (const s of candidates) {
            const hit = pool.find((r) => {
              const rs = String(r?.slug || '').toLowerCase();
              if (rs && rs === s) return true;
              const name = r?.language || r?.name || r?.label || '';
              return normalizeToDBSlug(name) === s;
            });
            if (hit) {
              got = { phrases: hit };
              break;
            }
          }
        } catch (e) {
          lastErr = e;
        }

        if (!got) throw lastErr || new Error(`No language data for ${slug}`);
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
  }, [slug, city]);

  const phrases = data?.phrases ?? {};
  const accommodations = phrases.accommodations || phrases.accommodation;
  const languageName = phrases.language || niceNameFromSlug(slug) || 'Language';

  const sections = [
    {
      key: 'essentials',
      title: 'Essentials',
      items: phrases.essentials,
      icon: (
        <svg className="section-icon" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      key: 'customs',
      title: 'Customs & Etiquette',
      items: phrases.customs,
      icon: (
        <svg className="section-icon" viewBox="0 0 24 24" fill="none">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <circle cx="12" cy="12" r="4" />
        </svg>
      ),
    },
    {
      key: 'transport',
      title: 'Transportation',
      items: phrases.transport,
      icon: (
        <svg className="section-icon" viewBox="0 0 24 24" fill="none">
          <path d="M7 17l13-13" />
          <path d="M7 17V7h10" />
        </svg>
      ),
    },
    {
      key: 'accommodation',
      title: 'Accommodation',
      items: accommodations,
      icon: (
        <svg className="section-icon" viewBox="0 0 24 24" fill="none">
          <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" />
          <path d="m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9" />
          <path d="M12 3v6" />
        </svg>
      ),
    },
    {
      key: 'dining',
      title: 'Dining',
      items: phrases.dining,
      icon: (
        <svg className="section-icon" viewBox="0 0 24 24" fill="none">
          <path d="M20 7H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1Z" />
          <path d="M7 7V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v3" />
          <path d="M12 12h.01" />
        </svg>
      ),
    },
    {
      key: 'shopping',
      title: 'Shopping',
      items: phrases.shopping,
      icon: (
        <svg className="section-icon" viewBox="0 0 24 24" fill="none">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      ),
    },
  ];

  const has = (arr) => Array.isArray(arr) && arr.length > 0;

  const availableTags = sections
    .map((s) => ({
      label: s.title,
      key: s.key,
      exists: has(s.items),
    }))
    .filter((t) => t.exists);

  const handleDownload = () => {
    window.print();
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const title = `${languageName} Language Guide`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        alert('Link copied to clipboard!');
      }
    } catch {}
  };

  return (
    <div className={`lang-guide ${montserrat.className}`}>
      {/* Header */}
      <div className="lg-header">
        <h1>{languageName} Language Guide</h1>
        <Link
          href={`/dashboard/${destination}?tripId=${encodeURIComponent(tripId)}`}
          className="close-btn"
        >
          Close ×
        </Link>
      </div>

      {/* Body */}
      <div className="lg-container">
        <p className="subtitle">Useful phrases for your trip</p>

        {loading ? (
          <div className="section-card">
            <div className="section-header">
              <p style={{ color: '#6b7280' }}>Loading…</p>
            </div>
          </div>
        ) : error ? (
          <div className="section-card">
            <div className="section-header">
              <p style={{ color: '#dc2626' }}>{error}</p>
            </div>
          </div>
        ) : !data ? (
          <div className="section-card">
            <div className="section-header">
              <p style={{ color: '#6b7280' }}>
                Select a language to view phrases.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Quick Categories */}
            {availableTags.length > 0 && (
              <div className="services-section">
                <h2 className="services-title">Quick Categories</h2>
                <div className="tags-container">
                  {availableTags.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      className="tag"
                      onClick={() => {
                        const el = document.querySelector(
                          `[data-section="${t.key}"]`
                        );
                        if (el)
                          el.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sections */}
            {sections.map((sec, idx) => {
              const arr = Array.isArray(sec.items) ? sec.items : [];
              if (!arr.length) return null;
              return (
                <div
                  className="section-card section"
                  key={sec.key}
                  data-section={sec.key}
                >
                  <div className="section-header">
                    <h2 className="section-title">
                      {/* color by order (like your static) */}
                      <span className={`icon-wrap i-${(idx % 6) + 1}`}>
                        {sec.icon}
                      </span>
                      {sec.title}
                    </h2>
                  </div>
                  <div className="phrases-grid">
                    {arr.map((p, i) => {
                      // Map "accommodation" → "accommodations" for lookup
                      const refKey =
                        sec.key === 'accommodation'
                          ? 'accommodations'
                          : sec.key;
                      const englishArr = ENGLISH_REFERENCE[refKey] || [];
                      const english = englishArr[i] || '';

                      // Only show English line if current guide is NOT English
                      const showEnglish = slug !== 'en' && english;

                      return (
                        <button
                          className="phrase-item"
                          key={i}
                          type="button"
                          onClick={(e) => {
                            const el = e.currentTarget;
                            el.style.transform = 'scale(0.98)';
                            setTimeout(() => {
                              el.style.transform = 'translateY(-1px)';
                            }, 100);
                          }}
                          title={`${p}${showEnglish ? ` — ${english}` : ''}`}
                        >
                          <span className="foreign">{p}</span>
                          {showEnglish && (
                            <span className="english">{english}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Actions */}
            <div className="action-buttons">
              <button className="btn-primary" onClick={handleDownload}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M9 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-4" />
                  <polyline points="9,11 12,14 15,11" />
                </svg>
                Download Guide
              </button>
              <button className="btn-secondary" onClick={handleShare}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                Share
              </button>
            </div>
          </>
        )}
      </div>

      {/* Scoped styles (from your HTML, namespaced under .lang-guide) */}
      <style jsx global>{`
        .lang-guide * {
          box-sizing: border-box;
        }
        .lang-guide {
          background-color: #f5f5f5;
          color: #333;
          min-height: 100vh;
          line-height: 1.5;
          font-family:
            -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .lang-guide .lg-header {
          background: white;
          padding: 20px 24px;
          border-bottom: 1px solid #e5e5e5;
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .lang-guide .lg-header h1 {
          font-size: 24px;
          font-weight: 600;
          color: #1a1a1a;
        }
        .lang-guide .close-btn {
          color: #666;
          font-size: 16px;
          background: none;
          border: none;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
        }
        .lang-guide .container,
        .lang-guide .lg-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 24px;
        }
        .lang-guide .subtitle {
          color: #666;
          font-size: 16px;
          margin-bottom: 32px;
          text-align: left;
        }
        .lang-guide .section-card {
          background: white;
          border-radius: 16px;
          margin-bottom: 24px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        }
        .lang-guide .section-header {
          padding: 24px;
          border-bottom: 1px solid #f0f0f0;
        }
        .lang-guide .section-title {
          font-size: 20px;
          font-weight: 600;
          color: #1a1a1a;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .lang-guide .section-icon {
          width: 24px;
          height: 24px;
          stroke-width: 2;
          flex-shrink: 0;
        }
        /* colored icons by order */
        .lang-guide .icon-wrap.i-1 .section-icon {
          stroke: #2563eb;
        }
        .lang-guide .icon-wrap.i-2 .section-icon {
          stroke: #059669;
        }
        .lang-guide .icon-wrap.i-3 .section-icon {
          stroke: #dc2626;
        }
        .lang-guide .icon-wrap.i-4 .section-icon {
          stroke: #7c3aed;
        }
        .lang-guide .icon-wrap.i-5 .section-icon {
          stroke: #ea580c;
        }
        .lang-guide .icon-wrap.i-6 .section-icon {
          stroke: #0891b2;
        }

        .lang-guide .phrases-grid {
          padding: 24px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 16px;
        }
        .lang-guide .phrase-item {
          padding: 16px;
          background: #f8f9fa;
          border-radius: 12px;
          font-size: 15px;
          color: #374151;
          transition: all 0.2s ease;
          cursor: pointer;
          border: 1px solid transparent;
          text-align: left;
        }
        .lang-guide .phrase-item:hover {
          background: #f1f5f9;
          border-color: #e2e8f0;
          transform: translateY(-1px);
        }

        .lang-guide .services-section {
          background: white;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 24px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        }
        .lang-guide .services-title {
          font-size: 18px;
          font-weight: 600;
          color: #1a1a1a;
          margin-bottom: 16px;
        }
        .lang-guide .tags-container {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }
        .lang-guide .tag {
          background: #f3f4f6;
          color: #374151;
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 500;
          border: 1px solid #e5e7eb;
          transition: all 0.2s ease;
        }
        .lang-guide .tag:hover {
          background: #dbeafe;
          border-color: #93c5fd;
        }

        .lang-guide .action-buttons {
          background: white;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          display: flex;
          gap: 16px;
          margin-bottom: 24px;
        }
        .lang-guide .btn-primary {
          background: #2563eb;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex: 1;
          justify-content: center;
          transition: background-color 0.2s ease;
        }
        .lang-guide .btn-primary:hover {
          background: #1d4ed8;
        }
        .lang-guide .btn-secondary {
          background: white;
          color: #374151;
          border: 1px solid #d1d5db;
          padding: 12px 24px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex: 1;
          justify-content: center;
          transition: all 0.2s ease;
        }
        .lang-guide .btn-secondary:hover {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        @media (max-width: 768px) {
          .lang-guide .lg-container {
            padding: 16px;
          }
          .lang-guide .lg-header {
            padding: 16px 20px;
          }
          .lang-guide .lg-header h1 {
            font-size: 20px;
          }
          .lang-guide .phrases-grid {
            grid-template-columns: 1fr;
            padding: 20px;
          }
          .lang-guide .action-buttons {
            flex-direction: column;
          }
        }

        /* print tweaks */
        @media print {
          .lang-guide .close-btn,
          .lang-guide .action-buttons,
          .lang-guide .services-section {
            display: none !important;
          }
          .lang-guide {
            background: white;
          }
          .lang-guide .section-card {
            box-shadow: none;
            border: 1px solid #e5e7eb;
          }
          .lang-guide .phrase-item {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
          }

          .lang-guide .phrase-item .english {
            font-size: 13px;
            color: #6b7280;
            margin-top: 4px; /* ensures next-line spacing */
          }
        }
      `}</style>
    </div>
  );
}
