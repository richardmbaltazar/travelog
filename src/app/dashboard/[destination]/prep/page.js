'use client';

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
} from 'lucide-react';

export default function PrepPage() {
  const { destination } = useParams();
  const router = useRouter();

  // ---- slug helpers: tolerate double-encoded URLs ----
  const safeDecodeSlug = (s = '') => {
    try {
      let prev = String(s);
      let cur = decodeURIComponent(prev);
      // keep decoding until it stops changing (handles %2520 etc.)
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
  const cityDecoded = safeDecodeSlug(raw); // "San Diego"
  const citySlug = encodeURIComponent(cityDecoded); // "San%20Diego"

  const [activeTab, setActiveTab] = useState('documents');
  const [showExchangeCalc, setShowExchangeCalc] = useState(false);
  const [amount, setAmount] = useState('100');
  const [destinationData, setDestinationData] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [currencyInfo, setCurrencyInfo] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [expanded, setExpanded] = useState({});

  const toggleCard = (idx) => setExpanded((s) => ({ ...s, [idx]: !s[idx] }));

  // utils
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

  useEffect(() => {
    async function fetchData() {
      try {
        // Use DECODED for data fetching
        const res = await fetch(
          `/api/dashboard?city=${encodeURIComponent(cityDecoded)}`
        );
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();

        const mappedDocuments = [];

        if (Array.isArray(data.documentation)) {
          data.documentation.forEach((doc) => {
            const requirement = doc.requirement || '';
            const looksLikeUrl = isURL(requirement);

            mappedDocuments.push({
              type: looksLikeUrl ? 'Documents Website' : requirement,
              url: looksLikeUrl ? requirement : null,
              required: true,
              status: 'required',
              validityNeeded: '',
              notes: '',
              lines: doc.description || [],
              icon: looksLikeUrl ? (
                <Globe className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              ),
              color: 'bg-[#fa6e50]',
            });
          });
        }

        if (data.electrical) {
          mappedDocuments.push({
            type: 'Power Outlet & Voltage',
            required: false,
            status: 'recommended',
            validityNeeded: `${data.electrical.voltage}V / ${data.electrical.plugTypes.join(', ')}`,
            notes: `Frequency ${data.electrical.frequency}Hz. Bring a universal adapter if needed`,
            icon: <Zap className="w-5 h-5" />,
            color: 'bg-[#6ec5f8]',
          });
        }

        if (data.emergencyInfo?.cities?.[0]?.contacts?.length) {
          mappedDocuments.push({
            type: 'Emergency Contact Numbers',
            required: true,
            status: 'required',
            validityNeeded: 'Local & international',
            notes: '',
            lines: data.emergencyInfo.cities[0].contacts.map(
              (c) => `${c.type}: ${c.number}${c.note ? ` (${c.note})` : ''}`
            ),
            icon: <Phone className="w-5 h-5" />,
            color: 'bg-[#a2dbfa]',
          });
        }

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

        mappedDocuments.push({
          type: 'Traveler Tips',
          required: false,
          status: 'recommended',
          validityNeeded: 'General advice',
          notes: (data.tips || []).join(', '),
          icon: <Lightbulb className="w-5 h-5" />,
          color: 'bg-[#1f77a2]',
        });

        setDocuments(mappedDocuments);

        setDestinationData({
          country: data.country || '',
          city: data.city || '',
          currency: data.currency?.name || 'USD',
          currencySymbol: data.currency?.symbol || '',
          flag: data.flag || '',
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
        console.error('Error loading data:', err);
      }
    }

    fetchData();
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
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(value);

  if (!destinationData) return <div>Loading...</div>;

  return (
    <div className="w-full min-h-screen bg-[#fefaf6] px-4 py-6">
      <div className="w-full max-w-screen-sm mx-auto bg-white px-4 py-5 sm:px-6 rounded-2xl shadow-lg border border-gray-100">
        <button
          // Use the re-encoded slug for navigation
          onClick={() => router.push(`/dashboard/${citySlug}`)}
          className="flex items-center text-sm text-blue-600 hover:underline mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div className="flex items-center space-x-3">
            <div className="text-3xl">{destinationData.flag}</div>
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
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
