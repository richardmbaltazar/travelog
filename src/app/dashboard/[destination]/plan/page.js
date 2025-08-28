'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Plus, Clock, Info, X } from 'lucide-react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
import withDragAndDropCJS from 'react-big-calendar/lib/addons/dragAndDrop';
import moment from 'moment';
import { parseISO } from 'date-fns';
import { getIdToken } from '@/utils/getIdToken';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

const localizer = momentLocalizer(moment);

// ensures works in both dev & prod
const withDragAndDropFn =
  typeof withDragAndDropCJS === 'function'
    ? withDragAndDropCJS
    : withDragAndDropCJS.default;

const DnDCalendar = withDragAndDropFn(BigCalendar);

// ---- Time helpers: store UTC ISO; read with new Date(iso) ----
const toUtcIso = (d) => (d instanceof Date ? d : new Date(d)).toISOString();

// ---- ID helpers ----
const normalizePlaceId = (v) =>
  typeof v === 'string' ? v.replace(/^places\//, '') : v;
const looksLikePlaceId = (v) =>
  typeof v === 'string' &&
  v.length >= 10 &&
  v.indexOf('|') === -1 &&
  /^[A-Za-z0-9_-]+$/.test(v);

function CustomToolbar({ onNavigate, date }) {
  const monthLabel = new Date(date).toLocaleString('default', {
    month: 'long',
  });
  const dayLabel = `Day ${new Date(date).getDate()}`;
  return (
    <div className="flex flex-col items-center justify-center gap-1 text-gray-800 text-sm mb-4">
      <div className="flex items-center gap-2">
        <span className="text-base font-bold">{monthLabel}</span>
      </div>
      <div className="flex items-center gap-4 text-gray-600">
        <button
          onClick={() => onNavigate('PREV')}
          className="text-2xl font-bold px-2 py-1 hover:text-black"
        >
          ‹
        </button>
        <span className="text-base font-semibold">{dayLabel}</span>
        <button
          onClick={() => onNavigate('NEXT')}
          className="text-2xl font-bold px-2 py-1 hover:text-black"
        >
          ›
        </button>
      </div>
    </div>
  );
}

export default function PlanGeneratorPage() {
  const router = useRouter();
  const { destination } = useParams();
  const searchParams = useSearchParams();

  const start = searchParams.get('start');
  const end = searchParams.get('end');
  const tripId = searchParams.get('tripId') || '';

  const [events, setEvents] = useState([]);
  const [dragItem, setDragItem] = useState(null);
  const [showTips, setShowTips] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [view, setView] = useState('day');
  const [date, setDate] = useState(
    start ? parseISO(start + 'T00:00:00') : new Date()
  );

  // Activities loaded from this trip's planner
  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(true);

  // Raw planner from backend (so we can seed calendar on load)
  const [originalPlanner, setOriginalPlanner] = useState([]);

  // Track which activities are currently scheduled (frontend-only “inPlanner”)
  const [scheduledIds, setScheduledIds] = useState(new Set());

  // Saving state for Done button
  const [saving, setSaving] = useState(false);

  // Remove any global loader that survived
  useEffect(() => {
    const el = document.getElementById('global-loading');
    if (el) el.remove();
  }, []);

  // Load planner by listing trips, then picking the matching tripId
  useEffect(() => {
    let abort = false;
    (async () => {
      if (!tripId) {
        console.warn('[Plan] No tripId in URL.');
        setActivities([]);
        setOriginalPlanner([]);
        setLoadingActivities(false);
        return;
      }

      setLoadingActivities(true);
      try {
        const token = await getIdToken();
        const res = await fetch('/api/trips', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`Trip fetch failed (${res.status})`);

        const data = await res.json();
        const trips = Array.isArray(data) ? data : data?.trips || [];

        const tripDoc = trips.find((t) => t._id === tripId || t.id === tripId);

        if (!tripDoc) {
          if (!abort) {
            setActivities([]);
            setOriginalPlanner([]);
          }
          return;
        }

        const rawPlanner = Array.isArray(tripDoc.planner)
          ? tripDoc.planner
          : [];

        // Store the raw planner so we can pre-seed the calendar
        setOriginalPlanner(rawPlanner);

        // normalize to draggable activities (default duration 1 hour; type food)
        const base = rawPlanner.map((p) => ({
          id: normalizePlaceId(p.placeId),
          placeId: normalizePlaceId(p.placeId),
          name:
            p.name ||
            p.displayName?.text ||
            p.place?.displayName?.text ||
            p.place?.name ||
            '',
          type: 'food',
          durationLabel: '1 hour',
          tailwindColor: 'bg-red-100 text-red-800',
        }));

        // hydrate names if still missing
        const needHydration = base.filter(
          (a) =>
            (!a.name || a.name.trim().length === 0) &&
            looksLikePlaceId(a.placeId)
        );
        if (needHydration.length) {
          await Promise.all(
            needHydration.map(async (a) => {
              try {
                const r = await fetch(
                  `/api/maps/place/${encodeURIComponent(a.placeId)}`,
                  { cache: 'no-store' }
                );
                if (!r.ok) return;
                const j = await r.json();
                const place = j?.place || j;
                a.name =
                  place?.displayName?.text ||
                  place?.name ||
                  place?.formattedAddress ||
                  a.name ||
                  '';
              } catch {}
            })
          );
        }

        const cleaned = base.filter((a) => a.name && a.name.trim().length > 0);
        if (!abort) setActivities(cleaned);
      } catch (e) {
        console.warn(e);
        if (!abort) {
          setActivities([]);
          setOriginalPlanner([]);
        }
      } finally {
        if (!abort) setLoadingActivities(false);
      }
    })();
    return () => {
      abort = true;
    };
  }, [tripId]);

  // Seed calendar events from saved planner (inPlanner=true) once planner & activities are ready
  useEffect(() => {
    if (!originalPlanner.length) {
      setEvents([]);
      setScheduledIds(new Set());
      return;
    }

    const byId = new Map(
      activities.map((a) => [normalizePlaceId(a.placeId), a])
    );
    const seeded = [];
    const scheduled = new Set();

    for (const p of originalPlanner) {
      if (!p?.inPlanner) continue;
      if (!p?.startTime || !p?.endTime) continue;

      const pid = normalizePlaceId(p.placeId);
      const src = byId.get(pid);

      const title =
        src?.name ||
        p.name ||
        p.displayName?.text ||
        p.place?.displayName?.text ||
        p.place?.name ||
        'Activity';

      const activity = src || {
        id: pid,
        placeId: pid,
        name: title,
        type: 'food',
        tailwindColor: 'bg-red-100 text-red-800',
      };

      seeded.push({
        title,
        start: new Date(p.startTime),
        end: new Date(p.endTime),
        activity,
        tailwindColor: activity.tailwindColor,
      });
      scheduled.add(pid);
    }

    setEvents(seeded);
    setScheduledIds(scheduled);
  }, [originalPlanner, activities]);

  // helper: recompute which placeIds are scheduled based on current events
  const recomputeScheduled = (evts) => {
    const s = new Set(
      evts
        .map((e) => normalizePlaceId(e.activity?.placeId))
        .filter((x) => looksLikePlaceId(x))
    );
    setScheduledIds(s);
  };

  // default every dropped item to exactly 1 hour + mark as scheduled (frontend)
  const handleDropFromOutside = ({ start }) => {
    if (dragItem) {
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      const next = [
        ...events,
        {
          title: dragItem.name,
          start,
          end,
          activity: dragItem,
          tailwindColor: dragItem.tailwindColor,
        },
      ];
      setEvents(next);
      recomputeScheduled(next);
      setDragItem(null);
    }
  };

  const handleEventResize = ({ event, start, end }) => {
    const next = events.map((e) => (e === event ? { ...e, start, end } : e));
    setEvents(next);
  };

  const handleEventDrop = ({ event, start, end }) => {
    const next = events.map((e) => (e === event ? { ...e, start, end } : e));
    setEvents(next);
  };

  const eventStyleGetter = (event) => {
    const colors = {
      food: '#FEE2E2',
      culture: '#FFEDD5',
      sightseeing: '#DBEAFE',
      leisure: '#CFFAFE',
      shopping: '#EDE9FE',
      nature: '#FEF9C3',
    };
    const backgroundColor = colors[event.activity?.type] || '#E5E7EB';
    return {
      style: {
        backgroundColor,
        color: '#1F2937',
        borderRadius: '0.75rem',
        padding: '0.5rem',
        fontSize: '0.75rem',
        border: '1px solid #ccc',
        height: '100%',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      },
    };
  };

  const EventWithDelete = ({ event }) => (
    <div className="relative h-full w-full px-2 py-1">
      <button
        onClick={(e) => {
          e.stopPropagation();
          const next = events.filter((ev) => ev !== event);
          setEvents(next);
          recomputeScheduled(next);
        }}
        className="absolute top-[-15] right-0 bg-white text-red-500 rounded-full w-4 h-4 text-xs flex items-center justify-center shadow-sm hover:bg-red-100 z-10"
      >
        ×
      </button>
      <span className="text-sm font-medium text-gray-800">{event.title}</span>
    </div>
  );

  // Build planner array + PATCH on Done, then go home
  const handleDone = async () => {
    if (saving) return;
    setSaving(true);
    try {
      // Map scheduled events by placeId (pick earliest start / latest end if multiple)
      const byId = new Map();
      for (const ev of events) {
        const pid = normalizePlaceId(ev.activity?.placeId || '');
        if (!looksLikePlaceId(pid)) continue;
        const cur = byId.get(pid);
        if (!cur) {
          byId.set(pid, { start: ev.start, end: ev.end });
        } else {
          byId.set(pid, {
            start: cur.start < ev.start ? cur.start : ev.start,
            end: cur.end > ev.end ? cur.end : ev.end,
          });
        }
      }

      // Start from all known activities → default to inPlanner:false
      const baseMap = new Map();
      for (const a of activities) {
        const pid = normalizePlaceId(a.placeId);
        if (looksLikePlaceId(pid)) {
          baseMap.set(pid, {
            placeId: pid,
            inPlanner: false,
          });
        }
      }

      // Overlay scheduled ones with true + UTC ISO times
      for (const [pid, span] of byId.entries()) {
        baseMap.set(pid, {
          placeId: pid,
          inPlanner: true,
          startTime: toUtcIso(span.start),
          endTime: toUtcIso(span.end),
        });
      }

      const planner = Array.from(baseMap.values());

      // If we have a tripId, save; otherwise just bounce home
      if (tripId) {
        const token = await getIdToken();
        const res = await fetch('/api/trips', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ tripId, planner }),
        });

        if (!res.ok) {
          const msg = await res.text().catch(() => '');
          console.error('[Plan] PATCH failed:', res.status, msg);
          // stay on page if save failed
          setSaving(false);
          return;
        }
      } else {
        console.warn(
          '[Plan] Missing tripId; skipping PATCH and returning home.'
        );
      }

      router.push('/');
      router.refresh?.();
    } catch (err) {
      console.error('[Plan] Save error:', err);
      setSaving(false);
    }
  };

  const handleClearAll = () => {
    setEvents([]);
    setScheduledIds(new Set());
    setShowClearConfirm(false);
  };

  function formatTripDuration(startDateStr, endDateStr) {
    if (!startDateStr || !endDateStr) return '—';
    const startDate = parseISO(startDateStr);
    const endDate = parseISO(endDateStr);
    const sameYear = startDate.getFullYear() === endDate.getFullYear();
    const sameMonth = sameYear && startDate.getMonth() === endDate.getMonth();
    if (sameYear && sameMonth) {
      return `${startDate.toLocaleDateString('en-US', { month: 'short' })} ${startDate.getDate()}–${endDate.getDate()}, ${startDate.getFullYear()}`;
    }
    if (sameYear) {
      const s = startDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      const e = endDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      return `${s} – ${e}, ${startDate.getFullYear()}`;
    }
    const s = startDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const e = endDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${s} – ${e}`;
  }

  const backHref = useMemo(() => {
    const base = `/dashboard/${destination}`;
    return tripId ? `${base}?tripId=${encodeURIComponent(tripId)}` : base;
  }, [destination, tripId]);

  return (
    <div className="min-h-screen flex flex-row relative bg-gray-50">
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
        <h1 className="text-md sm:text-lg font-semibold text-gray-800 bg-white px-4 py-2 rounded-xl shadow">
          Trip Duration: {formatTripDuration(start, end)}
        </h1>
      </div>

      <button
        onClick={() => router.push(backHref)}
        className="absolute top-4 left-4 z-30 p-2 bg-white shadow-md rounded-xl"
      >
        <ArrowLeft className="w-5 h-5 text-gray-600" />
      </button>

      <button
        onClick={() => setShowTips(true)}
        className="absolute top-4 right-4 z-30 p-2 bg-blue-100 rounded-full"
      >
        <Info className="w-5 h-5 text-blue-700" />
      </button>

      {/* Sidebar */}
      <div className="w-2/5 sm:w-2/5 bg-white pt-20 p-4 overflow-y-auto max-h-screen">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-4">
          <Plus className="w-4 h-4 text-blue-500" /> Activities
        </h2>

        {loadingActivities ? (
          <p className="text-xs text-gray-500">Loading your saved places…</p>
        ) : !activities.length ? (
          <p className="text-xs text-gray-500">
            You haven&apos;t added any activities yet. Go to Food &amp; or
            Places to Visit and tap “Add to trip.”
          </p>
        ) : (
          <div className="space-y-3">
            {activities.map((activity) => {
              const pid = normalizePlaceId(activity.placeId);
              const isScheduled = scheduledIds.has(pid);
              return (
                <div
                  key={activity.id}
                  draggable
                  onDragStart={() => setDragItem(activity)}
                  className={`p-3 rounded-xl border-2 border-dashed cursor-move text-xs hover:shadow-md ${activity.tailwindColor}`}
                  title={isScheduled ? 'Scheduled' : 'Drag into calendar'}
                >
                  <div className="flex justify-between mb-1">
                    <h3 className="font-semibold text-gray-800">
                      {activity.name} {isScheduled ? '• (inPlanner)' : ''}
                    </h3>
                    <Clock className="w-4 h-4 opacity-60" />
                  </div>
                  <p className="text-[10px] opacity-75 text-gray-700">1 hour</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Calendar */}
      <div className="w-3/5 sm:w-3/5 pt-20 p-4 flex flex-col">
        <DnDCalendar
          selectable
          resizable
          localizer={localizer}
          events={events}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          onEventDrop={handleEventDrop}
          onEventResize={handleEventResize}
          onDropFromOutside={handleDropFromOutside}
          dragFromOutsideItem={() => dragItem}
          style={{
            height: '75vh',
            backgroundColor: 'white',
            borderRadius: '1rem',
            padding: '1rem',
          }}
          components={{ toolbar: CustomToolbar, event: EventWithDelete }}
          draggableAccessor={() => true}
          resizableAccessor={() => true}
          views={['day']}
          eventPropGetter={eventStyleGetter}
        />

        <div className="mt-4 flex gap-3 justify-end">
          <button
            onClick={() => setShowClearConfirm(true)}
            className="px-4 py-2 border border-red-300 rounded-xl text-red-600 hover:bg-gray-50"
            disabled={saving}
          >
            Clear All
          </button>
          <button
            onClick={handleDone}
            className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-60"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {/* Tips modal */}
      {showTips && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 relative">
            <button
              onClick={() => setShowTips(false)}
              className="absolute top-5 right-5 text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-blue-100 text-blue-700 rounded-full p-2">
                <Info className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Planning Tips
              </h3>
            </div>
            <ul className="text-sm text-blue-800 list-disc list-inside space-y-2">
              <li>Allow travel time between activities</li>
              <li>Check opening hours for attractions</li>
              <li>Consider meal times in your schedule</li>
              <li>Leave buffer time for unexpected discoveries</li>
            </ul>
          </div>
        </div>
      )}

      {/* Clear confirm */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 relative">
            <button
              onClick={() => setShowClearConfirm(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Confirm Clear All?
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              This will remove all activities from your calendar.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setEvents([]);
                  setScheduledIds(new Set());
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
