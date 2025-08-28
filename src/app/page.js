'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuthState, useSignOut } from 'react-firebase-hooks/auth';
import {
  Plus,
  Menu,
  MapPin,
  Calendar,
  Users,
  Clock,
  Plane,
  Mountain,
  Camera,
  Coffee,
  Building,
  Waves,
  Edit3,
  X,
} from 'lucide-react';
import BurgerMenu from '@/components/layout/burgerMenu';
import EditProfileOverlay from '@/components/layout/EditProfileOverlay';
import { motion, AnimatePresence } from 'framer-motion';
import { getIdToken } from '@/utils/getIdToken';
import Image from 'next/image';

import citiesData from '@/data/cities.json';

const CITY_ID_TO_NAME = (() => {
  const m = new Map();
  (Array.isArray(citiesData) ? citiesData : []).forEach((c) => {
    const id = c?._id?.$oid || c?._id || c?.id;
    if (id) m.set(String(id), String(c.city));
  });
  return m;
})();

/* ---------- visuals ---------- */
const CARD_COLORS = [
  'from-[#E67E50] to-[#D86A47]',
  'from-[#BC8CF2] to-[#A073E8]',
  'from-[#6EC5F8] to-[#3CA1DA]',
  'from-[#C6F755] to-[#A8D946]',
  'from-[#A2DBFA] to-[#6EC5F8]',
  'from-[#E67E50] to-[#BC8CF2]',
];
const ICON_COMPONENTS = [Building, Coffee, Building, Camera, Mountain, Waves];

/* ---------- utils ---------- */
function resolveCityNameFromDestination(d) {
  if (!d) return null;

  // Object with a readable name
  if (typeof d === 'object') {
    const named = d.slug || d.name || d.city || d.title;
    if (named) return String(named);

    // Object with only an id? Try lookup.
    const maybeId = d._id?.$oid || d._id || d.id;
    if (maybeId && CITY_ID_TO_NAME.has(String(maybeId))) {
      return CITY_ID_TO_NAME.get(String(maybeId));
    }
    return null;
  }

  // String: could be an id or already a city name
  if (typeof d === 'string') {
    const s = d.trim();
    if (/^[a-fA-F0-9]{24}$/.test(s) && CITY_ID_TO_NAME.has(s))
      return CITY_ID_TO_NAME.get(s);
    return s; // treat as name
  }

  return null;
}

function destKeyForStats(val) {
  const name = resolveCityNameFromDestination(val);
  if (name) return name;
  if (val && typeof val === 'object' && val.country)
    return String(val.country).trim();
  return null;
}

function recalcStatsFromTrips(trips = []) {
  const total = trips.length;
  const countries = new Set(
    trips.map((t) => destKeyForStats(t.destination)).filter(Boolean)
  ).size;
  const year = new Date().getFullYear();
  const thisYear = trips.filter((t) => {
    const s = t?.startDate ? new Date(t.startDate) : null;
    const e = t?.endDate ? new Date(t.endDate) : null;
    return (s && s.getFullYear() === year) || (e && e.getFullYear() === year);
  }).length;
  return { total, countries, thisYear };
}

/** Build /dashboard/<city-name>/plan?start=YYYY-MM-DD&end=YYYY-MM-DD&tripId=... (from the TRIP object) */
function guessCitySlug(trip) {
  const name = resolveCityNameFromDestination(trip?.destination);
  return name ? encodeURIComponent(String(name)) : '';
}

function toYMD(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  // Always format in UTC so midnight-UTC doesn't shift to previous local day
  return d.toISOString().slice(0, 10);
}

function buildPlanHrefForTrip(trip) {
  const citySlug = guessCitySlug(trip);
  if (!citySlug) return '';
  const params = new URLSearchParams();
  const start = toYMD(trip?.startDate);
  const end = toYMD(trip?.endDate);
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  if (trip?._id || trip?.id) params.set('tripId', String(trip._id || trip.id));
  const qs = params.toString();
  return `/dashboard/${citySlug}/plan${qs ? `?${qs}` : ''}`;
}

/* ---------- modal primitives ---------- */
function useEscape(onClose, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose, enabled]);
}

function ModalShell({ open, onClose, children, ariaLabel }) {
  useEscape(onClose, open);
  if (!open) return null;
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/40"
            onMouseDown={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
          >
            <div
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function EditNameModal({ open, initialName, onCancel, onSave, saving, error }) {
  const [name, setName] = useState(initialName || '');
  const first = useRef(null);

  useEffect(() => {
    if (open) setName(initialName || '');
  }, [open, initialName]);

  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);

  return (
    <ModalShell open={open} onClose={onCancel} ariaLabel="Edit trip name">
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900">Rename trip</h3>
          <button
            onClick={onCancel}
            className="p-2 rounded-full hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <label className="block text-sm text-gray-600 mb-2">Trip name</label>
        <input
          ref={first}
          type="text"
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 focus:border-transparent"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="My awesome trip"
        />
        {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <button
            className="px-4 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 text-sm rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60"
            onClick={() => onSave(name.trim())}
            disabled={saving || !name.trim()}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function ConfirmDeleteModal({
  open,
  tripName,
  onCancel,
  onConfirm,
  deleting,
  error,
}) {
  return (
    <ModalShell open={open} onClose={onCancel} ariaLabel="Confirm delete">
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900">Delete trip</h3>
          <button
            onClick={onCancel}
            className="p-2 rounded-full hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <p className="text-sm text-gray-700">
          Are you sure you want to delete{' '}
          <span className="font-medium">“{tripName}”</span>?<br />
          This cannot be undone.
        </p>
        {error ? <p className="text-red-600 text-sm mt-3">{error}</p> : null}
        <div className="mt-4 flex justify-end gap-2">
          <button
            className="px-4 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function openTrip(router, trip) {
  const url = buildPlanHrefForTrip(trip);
  if (url) router.push(url);
  else
    router.push(
      `/search?tripId=${encodeURIComponent(trip?._id || trip?.id || '')}`
    );
}

/* ===================================================== */
export default function Home() {
  const [user, loading] = useAuthState(auth);
  const [signOut] = useSignOut(auth);
  const router = useRouter();

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // NEW: DB-backed user profile for side menu
  const [profile, setProfile] = useState(null);
  const [trips, setTrips] = useState([]); // raw trips with ids
  const [cards, setCards] = useState([]); // mapped card data shown in UI
  const [stats, setStats] = useState({ total: 0, countries: 0, thisYear: 0 });

  // Which trip card menu is open (tripId) or null
  const [openMenuId, setOpenMenuId] = useState(null);

  // Edit modal state
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameTripId, setRenameTripId] = useState(null);
  const [renameInitial, setRenameInitial] = useState('');
  const [renameSaving, setRenameSaving] = useState(false);
  const [renameError, setRenameError] = useState('');

  // Delete modal state
  const [delOpen, setDelOpen] = useState(false);
  const [delTripId, setDelTripId] = useState(null);
  const [delTripName, setDelTripName] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState('');

  /* ---------- auth gate ---------- */
  useEffect(() => {
    if (!loading && !user) router.push('/sign-in');
  }, [user, loading, router]);

  // Store token for API calls
  useEffect(() => {
    if (loading || !user) return;
    auth.currentUser
      ?.getIdToken?.(true)
      .then((idToken) => {
        localStorage.setItem('idToken', idToken);
        localStorage.setItem('authToken', idToken);
      })
      .catch((e) => console.warn('getIdToken failed:', e));
  }, [loading, user]);

  // Remove stray global loader if present
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  /* ---------- load trips ---------- */
  useEffect(() => {
    let cancelled = false;

    const mapTripsToCards = (list) =>
      (list || []).map((t, idx) => {
        const Icon = ICON_COMPONENTS[idx % ICON_COMPONENTS.length];
        const start = t?.startDate ? new Date(t.startDate) : null;
        const end = t?.endDate ? new Date(t.endDate) : null;
        const days =
          start && end
            ? Math.max(1, Math.round((end - start) / 86400000) + 1)
            : null;

        const ownerId = t?.userId ? String(t.userId) : null;
        const rawIds = Array.isArray(t?.travelerIds)
          ? t.travelerIds.map(String)
          : [];
        const merged = ownerId
          ? Array.from(new Set([ownerId, ...rawIds]))
          : rawIds;

        return {
          tripId: t._id || t.id,
          raw: t,
          name: t?.title || 'Untitled Trip',
          icon: <Icon className="w-8 h-8" />,
          color: CARD_COLORS[idx % CARD_COLORS.length],
          duration: days ? `${days} day${days > 1 ? 's' : ''}` : '—',
          travelers: Math.max(1, merged.length),
          date: start
            ? start.toLocaleString(undefined, {
                month: 'long',
                year: 'numeric',
              })
            : '',
        };
      });

    (async () => {
      if (loading || !user) return;
      try {
        const token = await getIdToken();
        const res = await fetch('/api/trips', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          cache: 'no-store',
        });
        if (!res.ok) {
          console.error('Failed to load trips', res.status);
          if (!cancelled) {
            setTrips([]);
            setCards([]);
            setStats({ total: 0, countries: 0, thisYear: 0 });
          }
          return;
        }
        const { trips: serverTrips = [] } = await res.json();

        console.log('API /api/trips → trips:', serverTrips);

        if (!cancelled) {
          setTrips(serverTrips);
          setCards(mapTripsToCards(serverTrips));
          setStats(recalcStatsFromTrips(serverTrips));
        }
      } catch (e) {
        console.error('Trips load error:', e);
        if (!cancelled) {
          setTrips([]);
          setCards([]);
          setStats({ total: 0, countries: 0, thisYear: 0 });
        }
      }
    })();

    // click-outside to close any open trip menu
    const onOutside = (ev) => {
      const inside = ev.target?.closest?.('[data-trip-menu]');
      if (!inside) setOpenMenuId(null);
    };
    document.addEventListener('pointerdown', onOutside);

    return () => {
      cancelled = true;
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [loading, user]);

  /* ---------- actions (now using modals) ---------- */
  const openRename = (tripId, currentTitle) => {
    setOpenMenuId(null);
    setRenameTripId(tripId);
    setRenameInitial(currentTitle || '');
    setRenameError('');
    setRenameOpen(true);
  };

  const performRename = async (newTitle) => {
    if (!newTitle || !renameTripId) {
      setRenameOpen(false);
      return;
    }
    setRenameSaving(true);
    setRenameError('');
    try {
      const token = await getIdToken();
      const res = await fetch('/api/trips', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tripId: renameTripId, title: newTitle }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(payload?.message || `Rename failed (${res.status})`);
      const updated = payload?.trip || payload;

      setTrips((prev) =>
        prev.map((t) =>
          String(t._id || t.id) === String(renameTripId) ? updated : t
        )
      );
      setCards((prev) =>
        prev.map((c) =>
          c.tripId === renameTripId
            ? { ...c, name: updated?.title || newTitle, raw: updated }
            : c
        )
      );
      setRenameOpen(false);
    } catch (e) {
      setRenameError(e?.message || 'Failed to rename trip');
    } finally {
      setRenameSaving(false);
    }
  };

  const openDelete = (tripId, tripName) => {
    setOpenMenuId(null);
    setDelTripId(tripId);
    setDelTripName(tripName || 'this trip');
    setDelError('');
    setDelOpen(true);
  };

  const performDelete = async () => {
    if (!delTripId) {
      setDelOpen(false);
      return;
    }
    setDelBusy(true);
    setDelError('');
    try {
      const token = await getIdToken();
      const res = await fetch('/api/trips', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tripId: delTripId }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.message || `Delete failed (${res.status})`);
      }
      setTrips((prev) => {
        const next = prev.filter(
          (t) => String(t._id || t.id) !== String(delTripId)
        );
        setCards((cards) => cards.filter((c) => c.tripId !== delTripId));
        setStats(recalcStatsFromTrips(next));
        return next;
      });
      setDelOpen(false);
    } catch (e) {
      setDelError(e?.message || 'Failed to delete trip');
    } finally {
      setDelBusy(false);
    }
  };

  /* ---------- UI ---------- */
  const handleCreateNew = () => router.push('/search');

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#fefaf6] to-[#A2DBFA]/10">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#3CA1DA] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading your adventures...</p>
        </div>
      </div>
    );
  }

  // DB-backed values for the side menu with fallbacks to Firebase user
  const menuName = profile?.name || user?.displayName || 'Traveler';
  const menuEmail = profile?.email || user?.email || '';
  const menuAvatar =
    profile?.profilePicture || user?.photoURL || '/google-logo.png';

  return (
    <div className="min-h-screen bg-[#fefaf6] px-4 py-6 font-sans relative">
      {/* Header */}
      <div className="relative flex justify-between items-center mb-8">
        <div className="flex flex-row">
          <div aria-hidden className="pointer-events-none mr-2">
            <Image
              src="/logo.png"
              alt="Travelog logo"
              width={100}
              height={100}
              priority
            />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Itineraries</h1>
            <p className="text-gray-600 text-sm mt-1">
              Plan your next adventure
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsMenuOpen(true)}
          className="w-12 h-12 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-start space-x-2 mb-2">
            <Plane className="w-5 h-5 text-[#3CA1DA]" />
            <span className="text-xs text-gray-500 whitespace-nowrap">
              Total Trips
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mx-0.25">
            {stats.total}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-start space-x-2 mb-2">
            <MapPin className="w-5 h-5 text-[#E67E50]" />
            <span className="text-xs text-gray-500 whitespace-nowrap">
              Countries
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mx-0.5">
            {stats.countries}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-start space-x-2 mb-2">
            <Calendar className="w-5 h-5 text-[#BC8CF2]" />
            <span className="text-xs text-gray-500 whitespace-nowrap">
              This Year
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mx-0.5">
            {stats.thisYear}
          </p>
        </div>
      </div>

      {/* Itinerary grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Create New */}
        <button
          onClick={handleCreateNew}
          className="aspect-square bg-gradient-to-br from-white to-gray-50 rounded-2xl border-2 border-dashed border-[#3CA1DA]/30 flex flex-col items-center justify-center text-[#3CA1DA] hover:border-[#3CA1DA]/60 hover:bg-[#3CA1DA]/5 transition-all duration-200 hover:scale-[1.02] shadow-sm"
        >
          <div className="w-16 h-16 bg-gradient-to-r from-[#3CA1DA] to-[#6EC5F8] rounded-2xl flex items-center justify-center mb-3 shadow-lg">
            <Plus className="w-8 h-8 text-white" />
          </div>
          <p className="text-sm font-semibold">Create New Trip</p>
          <p className="text-xs text-gray-500 mt-1">Start planning</p>
        </button>

        {/* Trips */}
        {cards.map((card, index) => {
          const rawTrip = card.raw;
          const isMenuOpenForCard = openMenuId === card.tripId;

          return (
            <div
              key={card.tripId || index}
              role="link"
              tabIndex={0}
              aria-label={`Open ${card.name}`}
              onClick={() => openTrip(router, rawTrip)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openTrip(router, rawTrip);
                }
              }}
              className="aspect-square bg-white rounded-2xl p-4 shadow-md flex flex-col border border-gray-100 relative overflow-hidden group cursor-pointer outline-none focus:ring-4 focus:ring-sky-300 focus:ring-offset-2"
            >
              {/* Gradient Overlay */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none`}
              />

              {/* Icon */}
              <div
                className={`w-12 h-12 bg-gradient-to-r ${card.color} rounded-xl flex items-center justify-center text-white mb-3 shadow-sm relative z-10`}
              >
                {card.icon}
              </div>

              {/* Content */}
              <div className="relative z-10 flex flex-col h-full">
                <h3 className="text-sm font-bold text-gray-900 text-left leading-tight">
                  {card.name}
                </h3>

                <div className="flex-grow" />

                <div className="pt-2 space-y-1 text-left">
                  <div className="flex items-center text-xs text-gray-600">
                    <Clock className="w-3 h-3 mr-1" />
                    {card.duration}
                  </div>
                  <div className="flex items-center text-xs text-gray-600">
                    <Users className="w-3 h-3 mr-1" />
                    {card.travelers} travelers
                  </div>
                  <div className="flex items-center text-xs text-gray-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    {card.date}
                  </div>
                </div>
              </div>

              {/* Pencil + dropdown */}
              <div className="absolute top-3 right-3" data-trip-menu>
                <button
                  type="button"
                  aria-label="Trip actions"
                  className="w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow-sm hover:bg-white relative z-20"
                  onClick={(e) =>
                    e.stopPropagation() ||
                    setOpenMenuId((prev) =>
                      prev === card.tripId ? null : card.tripId
                    )
                  }
                >
                  <Edit3 className="w-3.5 h-3.5 text-gray-600" />
                </button>

                <AnimatePresence>
                  {isMenuOpenForCard && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-36 bg-white rounded-xl shadow-lg border border-gray-100 z-30 overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                        onClick={() => openRename(card.tripId, card.name)}
                      >
                        Edit name
                      </button>

                      <button
                        className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                        onClick={() => {
                          setOpenMenuId(null);
                          const url = buildPlanHrefForTrip(rawTrip);
                          console.log('View trip → object:', rawTrip);
                          console.log(
                            'View trip → URL:',
                            url || '(fallback to /search)'
                          );
                          if (url) router.push(url);
                          else
                            router.push(
                              `/search?tripId=${encodeURIComponent(rawTrip._id || rawTrip.id)}`
                            );
                        }}
                      >
                        View
                      </button>

                      <button
                        className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        onClick={() => openDelete(card.tripId, card.name)}
                      >
                        Delete
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="mt-8 text-center">
        <p className="text-gray-500 text-sm">
          Tap the pencil to edit, view, or delete a trip
        </p>
      </div>

      {/* BurgerMenu / Profile */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/40"
              onClick={() => setIsMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="fixed inset-y-0 right-0 z-50 w-[90%] max-w-xs"
            >
              <BurgerMenu
                onClose={() => setIsMenuOpen(false)}
                onEditProfile={() => {
                  setIsMenuOpen(false);
                  setShowEditProfile(true);
                }}
                // NEW: pass DB-backed values so side menu reflects edits
                name={menuName}
                email={menuEmail}
                avatar={menuAvatar}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {showEditProfile && (
        <EditProfileOverlay
          onClose={() => setShowEditProfile(false)}
          user={user}
        />
      )}

      {/* Modals */}
      <EditNameModal
        open={renameOpen}
        initialName={renameInitial}
        saving={renameSaving}
        error={renameError}
        onCancel={() => setRenameOpen(false)}
        onSave={performRename}
      />
      <ConfirmDeleteModal
        open={delOpen}
        tripName={delTripName}
        deleting={delBusy}
        error={delError}
        onCancel={() => setDelOpen(false)}
        onConfirm={performDelete}
      />
    </div>
  );
}
