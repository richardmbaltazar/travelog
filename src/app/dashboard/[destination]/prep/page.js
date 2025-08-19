'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  FileText,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Info,
  Smartphone,
  Wallet,
  Phone,
  Zap,
  ShieldCheck,
  Lightbulb,
  ArrowLeft,
  RefreshCw,
  Globe,
  RefreshCw,
  Globe,
} from 'lucide-react';

import { getPrepWithCache } from '@/lib/cityDataCache';

export default function PrepPage() {
  const { destination } = useParams();
  const router = useRouter();

  // decode any %2520-style double encodes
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

  const raw = Array.isArray(destination) ? destination[0] : (destination ?? '');
  const cityDecoded = safeDecodeSlug(raw);
  const citySlug = encodeURIComponent(cityDecoded);

  const router = useRouter();

  // decode any %2520-style double encodes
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

  const raw = Array.isArray(destination) ? destination[0] : (destination ?? '');
  const cityDecoded = safeDecodeSlug(raw);
  const citySlug = encodeURIComponent(cityDecoded);

  const [activeTab, setActiveTab] = useState('documents');
  const [showExchangeCalc, setShowExchangeCalc] = useState(false);
  const [amount, setAmount] = useState('100');

  const [destinationData, setDestinationData] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [currencyInfo, setCurrencyInfo] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [expanded, setExpanded] = useState({});
  const [flagImgError, setFlagImgError] = useState(false);
  const toggleCard = (idx) => setExpanded((s) => ({ ...s, [idx]: !s[idx] }));

  // helpers
  const isURL = (str = '') => /^https?:\/\/\S+/i.test(str);
  const getDomain = (url = '') => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  };
  const faviconFor = (url = '') =>
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(getDomain(url))}&sz=64`;
  const stripBold = (txt = '') => String(txt).replace(/\*\*/g, '');
  const autoLinkAndStrip = (line) => {
    const urlRe = /(https?:\/\/[^\s)]+)([)\].,!?;:]*)/gi;
    const chunks = [];
    let lastIndex = 0;
    let m;
    const s = String(line);
    while ((m = urlRe.exec(s)) !== null) {
      const [full, url, trail = ''] = m;
      const before = s.slice(lastIndex, m.index);
      if (before)
        chunks.push(<span key={`b-${m.index}`}>{stripBold(before)}</span>);
      chunks.push(
        <a
          key={`u-${m.index}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-dotted hover:decoration-solid"
        >
          {url}
        </a>
      );
      if (trail) chunks.push(<span key={`t-${m.index}`}>{trail}</span>);
      lastIndex = m.index + full.length;
    }
    const rest = s.slice(lastIndex);
    if (rest) chunks.push(<span key="rest">{stripBold(rest)}</span>);
    return <>{chunks}</>;
  };

  // simple symbol fallback by ISO code
  const symbolFor = (code = '') => {
    const map = {
      USD: '$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      THB: '฿',
      CAD: 'C$',
      AUD: 'A$',
      MXN: 'MX$',
      KRW: '₩',
      INR: '₹',
      AED: 'د.إ',
      TRY: '₺',
      MYR: 'RM',
      SGD: 'S$',
      CNY: '¥',
      HKD: 'HK$',
      TWD: 'NT$',
      CZK: 'Kč',
      HUF: 'Ft',
      ZAR: 'R',
      SAR: '﷼',
      PEN: 'S/',
      VND: '₫',
    };
    return map[String(code).toUpperCase()] || '';
  };

  // ===== Flag helpers =====

  // emoji 🇺🇸 -> "US"
  const iso2FromEmoji = (emoji = '') => {
    if (!emoji) return null;
    const cps = Array.from(emoji, (ch) => ch.codePointAt(0) || 0);
    if (cps.length < 2) return null;
    const A = 0x1f1e6; // 'A'
    const code = cps
      .slice(0, 2)
      .map((cp) => String.fromCharCode(cp - A + 65))
      .join('');
    return /^[A-Z]{2}$/.test(code) ? code : null;
  };

  // "US" -> 🇺🇸
  const emojiFromISO2 = (iso2 = '') => {
    const code = String(iso2).toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return '';
    const A = 0x1f1e6; // 'A'
    return String.fromCodePoint(
      ...[...code].map((ch) => A + (ch.charCodeAt(0) - 65))
    );
  };

  // Country-name → ISO2 (covers your city list)
  const ISO_FROM_NAME = new Map([
    ['thailand', 'TH'],
    ['united kingdom', 'GB'],
    ['france', 'FR'],
    ['united arab emirates', 'AE'],
    ['uae', 'AE'],
    ['united states', 'US'],
    ['usa', 'US'],
    ['singapore', 'SG'],
    ['malaysia', 'MY'],
    ['turkey', 'TR'],
    ['japan', 'JP'],
    ['south korea', 'KR'],
    ['republic of korea', 'KR'],
    ['korea, republic of', 'KR'],
    ['china', 'CN'],
    ['spain', 'ES'],
    ['netherlands', 'NL'],
    ['italy', 'IT'],
    ['taiwan', 'TW'],
    ['austria', 'AT'],
    ['czech republic', 'CZ'],
    ['czechia', 'CZ'],
    ['ireland', 'IE'],
    ['india', 'IN'],
    ['saudi arabia', 'SA'],
    ['canada', 'CA'],
    ['peru', 'PE'],
    ['portugal', 'PT'],
    ['germany', 'DE'],
    ['south africa', 'ZA'],
    ['hungary', 'HU'],
    ['vietnam', 'VN'],
    ['mexico', 'MX'],
    ['dominican republic', 'DO'],
    ['belgium', 'BE'],
    ['australia', 'AU'],
    ['hong kong', 'HK'],
  ]);

  const iso2FromCountryName = (name = '') => {
    const key = name.trim().toLowerCase();
    return ISO_FROM_NAME.get(key) || null;
  };

  // FlagCDN URL from ISO2 or emoji
  const flagCdnUrl = ({ emoji, iso2 }) => {
    const code = (iso2 || iso2FromEmoji(emoji || '') || '').toLowerCase();
    return code ? `https://flagcdn.com/w40/${code}.png` : null;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getPrepWithCache(cityDecoded);
        if (cancelled) return;

        // ---- Documents (support both shapes) ----
        const docs = Array.isArray(data.documentation)
          ? data.documentation
          : Array.isArray(data.documents)
            ? data.documents
            : [];

        const mappedDocuments = [];

        docs.forEach((doc) => {
          const requirement = doc.requirement || doc.title || '';
          const looksLikeUrl = isURL(requirement);
          mappedDocuments.push({
            type: looksLikeUrl ? 'Documents Website' : requirement,
            url: looksLikeUrl ? requirement : null,
            required: true,
            status: 'required',
            validityNeeded: '',
            notes: '',
            lines: Array.isArray(doc.description) ? doc.description : [],
            icon: looksLikeUrl ? (
              <Globe className="w-5 h-5" />
            ) : (
              <FileText className="w-5 h-5" />
            ),
            color: 'bg-[#fa6e50]',
          });
        });

        // ---- Power / plugs ----
        const power = data.electrical || data.internet?.powerPlugType;
        if (power && (power.voltage || power.plugTypes?.length)) {
          mappedDocuments.push({
            type: 'Power Outlet & Voltage',
            required: false,
            status: 'recommended',
            validityNeeded: `${power.voltage ?? '—'}V / ${(power.plugTypes || []).join(', ')}`,
            notes: `Frequency ${power.frequency ?? '—'}Hz. Bring a universal adapter if needed`,
            icon: <Zap className="w-5 h-5" />,
            color: 'bg-[#6ec5f8]',
          });
        }

        // ---- Emergency contacts ----
        const em = data.emergencyInfo;
        if (em) {
          const lines = [];
          const pushIf = (label, arr) => {
            (Array.isArray(arr) ? arr : [])
              .filter(Boolean)
              .forEach((n) => lines.push(`${label}: ${n}`));
          };
          pushIf('Dispatch', em.dispatch?.all);
          pushIf('Police', em.police?.all);
          pushIf('Fire', em.fire?.all);
          pushIf('Ambulance', em.ambulance?.all);

          if (lines.length) {
            mappedDocuments.push({
              type: 'Emergency Contact Numbers',
              required: true,
              status: 'required',
              validityNeeded: 'Local & international',
              notes: '',
              lines,
              icon: <Phone className="w-5 h-5" />,
              color: 'bg-[#a2dbfa]',
            });
          }
        }

        // ---- Common Scams (always include)
        mappedDocuments.push({
          type: 'Common Scams',
          required: false,
          status: 'recommended',
          validityNeeded: 'Stay vigilant',
          notes:
            'Beware of fake tickets, overcharging, and street distractions',
          icon: <ShieldCheck className="w-5 h-5" />,
          color: 'bg-[#3ca1da]',
        });

        // ---- Traveler Tips (optional)
        const tips = Array.isArray(data.tips) ? data.tips : [];
        if (tips.length) {
          mappedDocuments.push({
            type: 'Traveler Tips',
            required: false,
            status: 'recommended',
            validityNeeded: 'General advice',
            notes: tips.join(', '),
            icon: <Lightbulb className="w-5 h-5" />,
            color: 'bg-[#1f77a2]',
          });
        }

        setDocuments(mappedDocuments);

        // ---- Top header info + robust flag derivation
        const currencyCode = data.currency?.name || 'USD';
        const currencySymbol = data.currency?.symbol || symbolFor(currencyCode);

        const rawCountry = data.country || data.countryName || '—';
        const iso2 =
          (data.countryCode && String(data.countryCode).toUpperCase()) ||
          iso2FromEmoji(data.flag) ||
          iso2FromCountryName(rawCountry) ||
          null;

        const flagEmoji = data.flag || (iso2 ? emojiFromISO2(iso2) : '');

        setDestinationData({
          country: rawCountry,
          city: data.city || cityDecoded,
          currency: currencyCode,
          currencySymbol,
          flag: flagEmoji, // keep emoji fallback
          countryCode: iso2, // normalized ISO2 if known
        });

        setCurrencyInfo({
          exchangeRate: Number(data.currency?.exchangeRate) || 1,
          paymentMethods: {
            cash: { accepted: 'Widely used', icon: <Wallet /> },
            card: { accepted: 'Major cities only', icon: <CreditCard /> },
            mobile: { accepted: 'Limited', icon: <Smartphone /> },
          },
        });

        setLastUpdated(new Date().toLocaleString());
      } catch (err) {
        console.error('Error loading prep data:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cityDecoded]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'required':
        return 'text-red-600 bg-red-50';
      case 'recommended':
        return 'text-amber-600 bg-amber-50';
      case 'not_required':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };
  const getStatusIcon = (status) => {
    switch (status) {
      case 'required':
        return <AlertTriangle className="w-4 h-4" />;
      case 'not_required':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const formatCurrency = (value, currency) =>
    new Intl.NumberFormat('en-US', {
  const formatCurrency = (value, currency) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(value);

  if (!destinationData) return <div>Loading...</div>;

  if (!destinationData) return <div>Loading...</div>;

  return (
    <div className="w-full min-h-screen bg-[#fefaf6] px-4 py-6">
      <div className="w-full max-w-screen-sm mx-auto bg-white px-4 py-5 sm:px-6 rounded-2xl shadow-lg border border-gray-100">
        <button
          onClick={() => router.push(`/dashboard/${citySlug}`)}
          onClick={() => router.push(`/dashboard/${citySlug}`)}
          className="flex items-center text-sm text-blue-600 hover:underline mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div className="flex items-center space-x-3">
            {(() => {
              const url = flagCdnUrl({
                emoji: destinationData.flag,
                iso2: destinationData.countryCode,
              });
              return url && !flagImgError ? (
                <img
                  src={url}
                  alt={`${destinationData.country} flag`}
                  className="h-6 w-8 rounded-sm ring-1 ring-gray-200 object-cover"
                  onError={() => setFlagImgError(true)}
                />
              ) : (
                <div className="text-3xl">{destinationData.flag}</div>
              );
            })()}
            {(() => {
              const url = flagCdnUrl({
                emoji: destinationData.flag,
                iso2: destinationData.countryCode,
              });
              return url && !flagImgError ? (
                <img
                  src={url}
                  alt={`${destinationData.country} flag`}
                  className="h-6 w-8 rounded-sm ring-1 ring-gray-200 object-cover"
                  onError={() => setFlagImgError(true)}
                />
              ) : (
                <div className="text-3xl">{destinationData.flag}</div>
              );
            })()}
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                {destinationData.country}
              </h2>
              <p className="text-gray-600 flex items-center text-sm">
                <MapPin className="w-4 h-4 mr-1" />
                {destinationData.city}
              </p>
            </div>
          </div>
          <div className="text-sm text-gray-600 flex items-center sm:text-right">
            <Clock className="w-4 h-4 mr-1" />
            Last updated: {lastUpdated}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mb-6 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('documents')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'documents'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Documents
          </button>
          <button
            onClick={() => setActiveTab('currency')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'currency'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <CreditCard className="w-4 h-4 inline mr-2" />
            Currency
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'documents' ? (
          <div className="space-y-4">
            {documents.map((doc, i) => (
              <div
                key={i}
                className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow"
                className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex space-x-3 items-start">
                  <div className="text-gray-600 mt-1">{doc.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {doc.url ? (
                          <>
                            <img
                              src={faviconFor(doc.url)}
                              alt=""
                              className="h-4 w-4 rounded-sm ring-1 ring-gray-200"
                            />
                            <span className="text-sm font-semibold text-gray-900 truncate">
                              {stripBold(doc.type)}
                            </span>
                          </>
                        ) : (
                          <h4 className="text-sm font-semibold text-gray-900">
                            {stripBold(doc.type)}
                          </h4>
                        )}
                        <span
                          className={`shrink-0 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(doc.status)}`}
                        >
                          {getStatusIcon(doc.status)}
                          <span className="ml-1 capitalize">
                            {doc.status.replace('_', ' ')}
                          </span>
                        </span>
                      </div>
                    </div>

                    {doc.url ? (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline mb-2 inline-block break-all"
                        title={doc.url}
                      >
                        {getDomain(doc.url)}
                      </a>
                    ) : null}

                    {doc.validityNeeded ? (
                      <p className="text-sm text-gray-600 mb-2">
                        <strong>Validity:</strong>{' '}
                        {stripBold(doc.validityNeeded)}
                      </p>
                    ) : null}

                    {Array.isArray(doc.lines) && doc.lines.length > 0 ? (
                      <>
                        <ul className="mt-1 space-y-1">
                          {(expanded[i]
                            ? doc.lines
                            : doc.lines.slice(0, 3)
                          ).map((line, j) => (
                            <li key={j} className="text-sm text-gray-700 flex">
                              <span className="mt-1 mr-2 inline-block h-1.5 w-1.5 rounded-full bg-gray-400" />
                              <span className="leading-5">
                                {autoLinkAndStrip(line)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {doc.lines.length > 3 && (
                          <button
                            onClick={() => toggleCard(i)}
                            className="mt-2 text-xs font-medium text-blue-600 hover:underline"
                          >
                            {expanded[i]
                              ? 'Show less'
                              : `Show ${doc.lines.length - 3} more`}
                          </button>
                        )}
                      </>
                    ) : doc.notes ? (
                      <p className="text-sm text-gray-500">
                        {stripBold(doc.notes)}
                      </p>
                    ) : null}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {doc.url ? (
                          <>
                            <img
                              src={faviconFor(doc.url)}
                              alt=""
                              className="h-4 w-4 rounded-sm ring-1 ring-gray-200"
                            />
                            <span className="text-sm font-semibold text-gray-900 truncate">
                              {stripBold(doc.type)}
                            </span>
                          </>
                        ) : (
                          <h4 className="text-sm font-semibold text-gray-900">
                            {stripBold(doc.type)}
                          </h4>
                        )}
                        <span
                          className={`shrink-0 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(doc.status)}`}
                        >
                          {getStatusIcon(doc.status)}
                          <span className="ml-1 capitalize">
                            {doc.status.replace('_', ' ')}
                          </span>
                        </span>
                      </div>
                    </div>

                    {doc.url ? (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline mb-2 inline-block break-all"
                        title={doc.url}
                      >
                        {getDomain(doc.url)}
                      </a>
                    ) : null}

                    {doc.validityNeeded ? (
                      <p className="text-sm text-gray-600 mb-2">
                        <strong>Validity:</strong>{' '}
                        {stripBold(doc.validityNeeded)}
                      </p>
                    ) : null}

                    {Array.isArray(doc.lines) && doc.lines.length > 0 ? (
                      <>
                        <ul className="mt-1 space-y-1">
                          {(expanded[i]
                            ? doc.lines
                            : doc.lines.slice(0, 3)
                          ).map((line, j) => (
                            <li key={j} className="text-sm text-gray-700 flex">
                              <span className="mt-1 mr-2 inline-block h-1.5 w-1.5 rounded-full bg-gray-400" />
                              <span className="leading-5">
                                {autoLinkAndStrip(line)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {doc.lines.length > 3 && (
                          <button
                            onClick={() => toggleCard(i)}
                            className="mt-2 text-xs font-medium text-blue-600 hover:underline"
                          >
                            {expanded[i]
                              ? 'Show less'
                              : `Show ${doc.lines.length - 3} more`}
                          </button>
                        )}
                      </>
                    ) : doc.notes ? (
                      <p className="text-sm text-gray-500">
                        {stripBold(doc.notes)}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                1 USD = {destinationData.currencySymbol}
                {currencyInfo?.exchangeRate?.toFixed(2)}
                1 USD = {destinationData.currencySymbol}
                {currencyInfo?.exchangeRate?.toFixed(2)}
              </h3>
              <div className="text-sm text-gray-600 flex items-center">
                <RefreshCw className="w-4 h-4 mr-1" /> {lastUpdated}
              </div>
            </div>


            <div>
              <button
                onClick={() => setShowExchangeCalc(!showExchangeCalc)}
                className="text-blue-600 hover:underline text-sm"
              >
                {showExchangeCalc ? 'Hide' : 'Show'} Calculator
              </button>
              {showExchangeCalc && (
                <div className="mt-3 flex items-center space-x-4">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="border px-2 py-1 rounded-md w-32"
                  />
                  <span>=</span>
                  <span className="text-blue-600 font-semibold">
                    {formatCurrency(
                      (Number(amount) || 0) * (currencyInfo?.exchangeRate || 1),
                      (Number(amount) || 0) * (currencyInfo?.exchangeRate || 1),
                      destinationData.currency
                    )}
                  </span>
                </div>
              )}
            </div>

            <div>
              <h4 className="font-semibold text-gray-800 mb-2">
                Payment Methods
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {currencyInfo &&
                  Object.entries(currencyInfo.paymentMethods).map(
                    ([method, { accepted, icon }]) => (
                      <div
                        key={method}
                        className="border border-gray-200 rounded-lg p-4 text-center"
                      >
                        <div className="flex justify-center mb-2 text-gray-700">
                          {icon}
                        </div>
                        <div className="font-medium capitalize">{method}</div>
                        <div className="text-sm text-gray-500">{accepted}</div>
                      </div>
                    )
                  )}
                {currencyInfo &&
                  Object.entries(currencyInfo.paymentMethods).map(
                    ([method, { accepted, icon }]) => (
                      <div
                        key={method}
                        className="border border-gray-200 rounded-lg p-4 text-center"
                      >
                        <div className="flex justify-center mb-2 text-gray-700">
                          {icon}
                        </div>
                        <div className="font-medium capitalize">{method}</div>
                        <div className="text-sm text-gray-500">{accepted}</div>
                      </div>
                    )
                  )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
