'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { Menu } from 'lucide-react';
import { FaPlane, FaArrowLeft } from 'react-icons/fa';
import { HiChevronRight } from 'react-icons/hi';
import { motion } from 'framer-motion';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import { usePlaneTransition } from '@/components/layout/PlaneTransition';
import { getIdToken } from '@/utils/getIdToken';

import citiesData from '@/data/cities.json';

const brandBlue = '#4EB6E9';

/* ---------- global loader ----------- */
function showGlobalLoader() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('global-loading')) return;

  const el = document.createElement('div');
  el.id = 'global-loading';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = `
    position: fixed; inset: 0; z-index: 2147483647;
    background: rgba(255,255,255,0.9);
    -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center;
  `;

  const spinner = document.createElement('div');
  spinner.style.cssText = `
    width: 48px; height: 48px; border-radius: 9999px;
    border: 4px solid ${brandBlue}33; border-top-color: ${brandBlue};
    animation: global-spin 0.9s linear infinite;
  `;

  const style = document.createElement('style');
  style.innerHTML = `@keyframes global-spin { to { transform: rotate(360deg); } }`;

  el.appendChild(style);
  el.appendChild(spinner);
  document.body.appendChild(el);
}
function hideGlobalLoader() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('global-loading');
  if (el) el.remove();
}

/* ---------- city resolver (from local JSON) ----------- */
function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\bcity\b/g, '')
    .trim();
}

function alias(input) {
  // quick common shorthands
  const n = normalize(input);
  const map = {
    nyc: 'new york',
    la: 'los angeles',
    sf: 'san francisco',
    hk: 'hong kong',
    hcmc: 'ho chi minh',
    saigon: 'ho chi minh',
  };
  return map[n] || input;
}

/** Returns { id, cityName } if found, else null */
function findCityByName(toInput) {
  if (!toInput) return null;
  const withAlias = alias(toInput);

  const list = Array.isArray(citiesData) ? citiesData : [];
  const normInput = normalize(withAlias);

  let found = list.find((c) => normalize(c.city) === normInput);
  if (!found) found = list.find((c) => normalize(c.city).startsWith(normInput));
  if (!found) found = list.find((c) => normalize(c.city).includes(normInput));
  if (!found) return null;

  const id = (found?._id && (found._id.$oid || found._id)) || found.id || null;
  return id ? { id: String(id), cityName: found.city } : null;
}

/* ---------- local date helpers (avoid UTC off-by-one) ----------- */
const toLocalDateInput = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const today = new Date();
const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);

export default function SearchPage() {
  // FROM is fixed + not editable now
  const FROM_LABEL = 'Home';

  const [to, setTo] = useState('San Diego');
  const [startDate, setStartDate] = useState(toLocalDateInput(today)); // today
  const [endDate, setEndDate] = useState(toLocalDateInput(tomorrow)); // tomorrow
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [user] = useAuthState(auth);
  const [destinationList, setDestinationList] = useState([]);

  const { startPlaneTransition } = usePlaneTransition();

  // Next.js Link target; updated after we create the trip
  const [nextHref, setNextHref] = useState('#');

  const handleSearchClick = async (e) => {
    e.preventDefault();

    try {
      if (!user) {
        alert('Please sign in first.');
        return;
      }

      showGlobalLoader();

      const idToken = await getIdToken();
      if (!idToken) throw new Error('Missing auth token');

      // Resolve destination against local cities.json
      const match = findCityByName(to);
      const destinationId = match?.id || null;
      const displayCity = match?.cityName || to?.trim() || 'Trip';

      // Build title and create the trip
      const title = `${displayCity} (${startDate} → ${endDate})`;

      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title,
          destination: destinationId,
          startDate,
          endDate,
          planner: [],
          travelerIds: [],
        }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.message || `Create trip failed (${res.status})`);
      }

      const data = await res.json();
      const tripId = data?.tripId ?? data?.id ?? data?.trip?._id ?? data?._id;

      // Persist dates for downstream pages that might still read from localStorage
      localStorage.setItem('travelogStartDate', startDate);
      localStorage.setItem('travelogEndDate', endDate);

      // Build target URL (consistent with your “View” page)
      const citySlug = encodeURIComponent(displayCity);
      const href = `/dashboard/${citySlug}?tripId=${encodeURIComponent(
        String(tripId || '')
      )}`;

      setNextHref(href);

      // Plane animation then navigate (keeping Link instead of router)
      requestAnimationFrame(() => {
        startPlaneTransition(href);
        window.location.href = href;
      });
    } catch (err) {
      hideGlobalLoader();
      alert(err?.message || 'Could not create trip');
    }
  };

  useEffect(() => {
    (async () => {
      const res = await fetch('/api/search', {
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });
      const data = await res.json();
      await setDestinationList(data);
    })();
  }, []);

  return (
    <div className="relative min-h-screen bg-[#fefaf6] font-sans overflow-hidden">
      {/* === Top Bar === */}
      <div className="flex justify-between items-center px-4 pt-6">
        <Link href="/" className="text-xl text-black">
          <FaArrowLeft />
        </Link>

        <button
          onClick={() => setIsMenuOpen(true)}
          className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
          style={{ backgroundColor: brandBlue, color: 'white' }}
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* === Search Card === */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="flex flex-col items-center justify-start px-4 py-6"
      >
        {/* Header */}
        <div
          className="w-full max-w-sm rounded-t-[2rem] text-white flex items-center justify-between px-4 py-4 relative mt-2"
          style={{ backgroundColor: brandBlue }}
        >
          <div className="flex items-center gap-3">
            <Image
              src="/logo-whitebg.png"
              alt="Travelog Logo"
              width={64}
              height={64}
              className="object-contain rounded-full"
            />
            <h1 className="text-2xl font-bold tracking-wide text-white">
              TRAVELOG
            </h1>
          </div>
        </div>

        {/* Card Body */}
        <div className="relative w-full max-w-sm bg-white rounded-b-[2rem] shadow-md px-6 py-6 space-y-6 -mt-1 z-0">
          <div className="text-center mb-2">
            <h2 className="text-lg font-semibold" style={{ color: brandBlue }}>
              Flight Search
            </h2>
          </div>

          {/* Ticket notches + dotted line */}
          <div className="absolute -left-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10" />
          <div className="absolute -right-3 top-14 w-6 h-6 bg-[#fefaf6] rounded-full z-10" />
          <div
            className="absolute left-3 right-3 top-16 border-t-2 border-dotted z-10"
            style={{ borderColor: `${brandBlue}4D` }}
          />

          {/* From (fixed, not editable) */}
          <div className="mt-10">
            <p className="text-xs font-semibold text-gray-500 mb-1">FROM</p>
            <div className="w-full text-xl font-bold">{FROM_LABEL}</div>
          </div>

          {/* Plane divider */}
          <div className="flex items-center justify-center">
            <hr
              className="flex-grow"
              style={{ borderColor: `${brandBlue}80`, borderWidth: 1 }}
            />
            <div
              className="mx-3 text-white rounded-full p-3"
              style={{ backgroundColor: brandBlue }}
            >
              <FaPlane className="w-4 h-4" />
            </div>
            <hr
              className="flex-grow"
              style={{ borderColor: `${brandBlue}80`, borderWidth: 1 }}
            />
          </div>

          {/* To */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1">TO</p>
            <input
              list="toDestination"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full text-xl font-bold bg-transparent focus:outline-none"
              placeholder="Enter destination"
            />
            <datalist id="toDestination">
              {destinationList ? (
                destinationList.map((city) => {
                  return <option value={city} key={city}></option>;
                })
              ) : (
                <></>
              )}
            </datalist>
          </div>

          {/* Dates (defaults: today/tomorrow; still editable) */}
          <div>
            <p
              className="text-sm font-semibold mb-2"
              style={{ color: brandBlue }}
            >
              Dates
            </p>
            <div className="flex gap-2 items-center">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border"
                style={{ borderColor: '#e5e7eb' }}
                onFocus={(e) => (e.currentTarget.style.borderColor = brandBlue)}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
              />
              <HiChevronRight className="text-gray-400 w-6 h-6" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border"
                style={{ borderColor: '#e5e7eb' }}
                onFocus={(e) => (e.currentTarget.style.borderColor = brandBlue)}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
              />
            </div>
          </div>

          {/* Search CTA (Link; we intercept to create trip first) */}
          <Link
            href={nextHref || '#'}
            onClick={handleSearchClick}
            className="block text-center w-full text-white font-bold py-3 rounded-full text-lg"
            style={{ backgroundColor: brandBlue }}
            prefetch={false}
          >
            Search
          </Link>
        </div>
      </motion.div>

      {/* === Overlays === */}
      {isMenuOpen && (
        <BurgerMenu
          onClose={() => setIsMenuOpen(false)}
          onEditProfile={() => {
            setIsMenuOpen(false);
            setShowEditProfile(true);
          }}
        />
      )}

      {showEditProfile && user && (
        <EditProfileOverlay
          onClose={() => setShowEditProfile(false)}
          user={user}
        />
      )}
    </div>
  );
}
