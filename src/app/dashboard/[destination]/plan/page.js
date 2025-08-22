"use client";

import React, { useState, useEffect } from "react";
import { ArrowLeft, Plus, Clock, Info, X } from "lucide-react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Calendar as BigCalendar, momentLocalizer } from "react-big-calendar";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import moment from "moment";
import { parseISO } from "date-fns";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";

const localizer = momentLocalizer(moment);
const DnDCalendar = withDragAndDrop(BigCalendar);

const activities = [
  {
    id: 1,
    name: "Museum Visit",
    duration: "2 hours",
    type: "culture",
    color: "bg-orange-100 border-orange-300 text-orange-800",
    tailwindColor: "bg-orange-100 text-orange-800",
  },
  {
    id: 2,
    name: "Local Restaurant",
    duration: "1.5 hours",
    type: "food",
    color: "bg-red-100 border-red-300 text-red-800",
    tailwindColor: "bg-red-100 text-red-800",
  },
  {
    id: 3,
    name: "City Walking Tour",
    duration: "3 hours",
    type: "sightseeing",
    color: "bg-blue-100 border-blue-300 text-blue-800",
    tailwindColor: "bg-blue-100 text-blue-800",
  },
  {
    id: 4,
    name: "Beach Time",
    duration: "4 hours",
    type: "leisure",
    color: "bg-cyan-100 border-cyan-300 text-cyan-800",
    tailwindColor: "bg-cyan-100 text-cyan-800",
  },
  {
    id: 5,
    name: "Shopping District",
    duration: "2 hours",
    type: "shopping",
    color: "bg-purple-100 border-purple-300 text-purple-800",
    tailwindColor: "bg-purple-100 text-purple-800",
  },
  {
    id: 6,
    name: "Sunset Viewpoint",
    duration: "1 hour",
    type: "nature",
    color: "bg-yellow-100 border-yellow-300 text-yellow-800",
    tailwindColor: "bg-yellow-100 text-yellow-800",
  },
  {
    id: 7,
    name: "Local Market",
    duration: "2 hours",
    type: "culture",
    color: "bg-green-100 border-green-300 text-green-800",
    tailwindColor: "bg-green-100 text-green-800",
  },
  {
    id: 8,
    name: "Coffee Shop",
    duration: "1 hour",
    type: "food",
    color: "bg-amber-100 border-amber-300 text-amber-800",
    tailwindColor: "bg-amber-100 text-amber-800",
  },
];

function CustomToolbar({ label, onNavigate, date }) {
  const monthLabel = new Date(date).toLocaleString("default", {
    month: "long",
  });
  const dayLabel = `Day ${new Date(date).getDate()}`;

  return (
    <div className="flex flex-col items-center justify-center gap-1 text-gray-800 text-sm mb-4">
      {/* Month Row */}
      <div className="flex items-center gap-2">
        <span className="text-base font-bold">{monthLabel}</span>
      </div>

      {/* Day Row */}
      <div className="flex items-center gap-4 text-gray-600">
        <button
          onClick={() => onNavigate("PREV")}
          className="text-2xl font-bold px-2 py-1 hover:text-black"
        >
          ‹
        </button>
        <span className="text-base font-semibold">{dayLabel}</span>
        <button
          onClick={() => onNavigate("NEXT")}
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
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  const [events, setEvents] = useState([]);
  const [dragItem, setDragItem] = useState(null);
  const [showTips, setShowTips] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [view, setView] = useState("day");
  const [date, setDate] = useState(
    start ? parseISO(start + "T00:00:00") : new Date(),
  );

  // Remove loader if it survived to this page
  useEffect(() => {
    const el = document.getElementById("global-loading");
    if (el) el.remove();
  }, []);

  const handleDropFromOutside = ({ start }) => {
    if (dragItem) {
      const [durationValue] = dragItem.duration.split(" ");
      const durationHours = parseFloat(durationValue);
      const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

      setEvents((prev) => [
        ...prev,
        {
          title: dragItem.name,
          start,
          end,
          activity: dragItem,
          tailwindColor: dragItem.tailwindColor,
        },
      ]);
      setDragItem(null);
    }
  };

  const handleEventResize = ({ event, start, end }) => {
    setEvents((prev) =>
      prev.map((e) => (e === event ? { ...e, start, end } : e)),
    );
  };

  const handleEventDrop = ({ event, start, end }) => {
    setEvents((prev) =>
      prev.map((e) => (e === event ? { ...e, start, end } : e)),
    );
  };

  const eventStyleGetter = (event) => {
    const tailwindColors = {
      food: "#FEE2E2", // red-100
      culture: "#FFEDD5", // orange-100
      sightseeing: "#DBEAFE", // blue-100
      leisure: "#CFFAFE", // cyan-100
      shopping: "#EDE9FE", // purple-100
      nature: "#FEF9C3", // yellow-100
    };

    const backgroundColor = tailwindColors[event.activity?.type] || "#E5E7EB"; // fallback gray-200

    return {
      style: {
        backgroundColor,
        color: "#1F2937", // text-gray-800
        borderRadius: "0.75rem",
        padding: "0.5rem",
        fontSize: "0.75rem",
        border: "1px solid #ccc",
        height: "100%",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      },
    };
  };

  const EventWithDelete = ({ event }) => {
    return (
      <div className="relative h-full w-full px-2 py-1">
        {/* Close Button in Top Right */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setEvents((prev) => prev.filter((ev) => ev !== event));
          }}
          className="absolute top-[-15] right-0 bg-white text-red-500 rounded-full w-4 h-4 text-xs flex items-center justify-center shadow-sm hover:bg-red-100 z-10"
        >
          ×
        </button>

        {/* Event Title */}
        <span className="text-sm font-medium text-gray-800">{event.title}</span>
      </div>
    );
  };

  const handleDone = () => {
    console.log("Scheduled Events:", events);
  };

  const handleClearAll = () => {
    setEvents([]);
    setShowClearConfirm(false);
  };

  function formatTripDuration(startDateStr, endDateStr) {
    const startDate = parseISO(startDateStr);
    const endDate = parseISO(endDateStr);

    const sameYear = startDate.getFullYear() === endDate.getFullYear();
    const sameMonth = sameYear && startDate.getMonth() === endDate.getMonth();

    if (sameYear && sameMonth) {
      // Jan 5–12, 2025
      return `${startDate.toLocaleDateString("en-US", { month: "short" })} ${startDate.getDate()}–${endDate.getDate()}, ${startDate.getFullYear()}`;
    }

    if (sameYear) {
      // Jan 29 – Feb 3, 2025
      const startStr = startDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const endStr = endDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      return `${startStr} – ${endStr}, ${startDate.getFullYear()}`;
    }

    // Dec 30, 2025 – Jan 2, 2026
    const startStr = startDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const endStr = endDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${startStr} – ${endStr}`;
  }

  return (
    <div className="min-h-screen flex flex-row relative bg-gray-50">
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
        <h1 className="text-md sm:text-lg font-semibold text-gray-800 bg-white px-4 py-2 rounded-xl shadow">
          Trip Duration: {formatTripDuration(start, end)}
        </h1>
      </div>

      <button
        onClick={() => router.push(`/dashboard/${destination}`)}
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

      <div className="w-2/5 sm:w-2/5 bg-white pt-20 p-4 overflow-y-auto max-h-screen">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-4">
          <Plus className="w-4 h-4 text-blue-500" /> Activities
        </h2>
        <div className="space-y-3">
          {activities.map((activity) => (
            <div
              key={activity.id}
              draggable
              onDragStart={() => setDragItem(activity)}
              className={`p-3 rounded-xl border-2 border-dashed cursor-move text-xs hover:shadow-md ${activity.color}`}
            >
              <div className="flex justify-between mb-1">
                <h3 className="font-semibold text-gray-800">{activity.name}</h3>
                <Clock className="w-4 h-4 opacity-60" />
              </div>
              <p className="text-[10px] opacity-75 text-gray-700">
                {activity.duration}
              </p>
            </div>
          ))}
        </div>
      </div>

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
            height: "75vh",
            backgroundColor: "white",
            borderRadius: "1rem",
            padding: "1rem",
          }}
          components={{ toolbar: CustomToolbar, event: EventWithDelete }}
          draggableAccessor={() => true}
          resizableAccessor={() => true}
          views={["day"]}
          eventPropGetter={eventStyleGetter}
        />

        <div className="mt-4 flex gap-3 justify-end">
          <button
            onClick={() => setShowClearConfirm(true)}
            className="px-4 py-2 border border-red-300 rounded-xl text-red-600 hover:bg-gray-50"
          >
            Clear All
          </button>
          <button
            onClick={handleDone}
            className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600"
          >
            Done
          </button>
        </div>
      </div>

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
                onClick={handleClearAll}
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
