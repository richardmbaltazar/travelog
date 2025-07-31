// PlanGeneratorPage.jsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Plus,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
  Info,
} from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';

const activities = [
  {
    id: 1,
    name: 'Museum Visit',
    duration: '2 hours',
    type: 'culture',
    color: 'bg-orange-100 border-orange-300 text-orange-800',
  },
  {
    id: 2,
    name: 'Local Restaurant',
    duration: '1.5 hours',
    type: 'food',
    color: 'bg-red-100 border-red-300 text-red-800',
  },
  {
    id: 3,
    name: 'City Walking Tour',
    duration: '3 hours',
    type: 'sightseeing',
    color: 'bg-blue-100 border-blue-300 text-blue-800',
  },
  {
    id: 4,
    name: 'Beach Time',
    duration: '4 hours',
    type: 'leisure',
    color: 'bg-cyan-100 border-cyan-300 text-cyan-800',
  },
  {
    id: 5,
    name: 'Shopping District',
    duration: '2 hours',
    type: 'shopping',
    color: 'bg-purple-100 border-purple-300 text-purple-800',
  },
  {
    id: 6,
    name: 'Sunset Viewpoint',
    duration: '1 hour',
    type: 'nature',
    color: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  },
  {
    id: 7,
    name: 'Local Market',
    duration: '2 hours',
    type: 'culture',
    color: 'bg-green-100 border-green-300 text-green-800',
  },
  {
    id: 8,
    name: 'Coffee Shop',
    duration: '1 hour',
    type: 'food',
    color: 'bg-amber-100 border-amber-300 text-amber-800',
  },
  {
    id: 9,
    name: 'Test',
    duration: '1 hour',
    type: 'food',
    color: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  },
  {
    id: 10,
    name: 'Test2',
    duration: '1 hour',
    type: 'food',
    color: 'bg-orange-100 border-orange-300 text-orange-800',
  },
  {
    id: 11,
    name: 'Test3',
    duration: '1 hour',
    type: 'food',
    color: 'bg-blue-100 border-blue-300 text-blue-800',
  },
];

const timeSlots = [
  '8 am',
  '9 am',
  '10 am',
  '11 am',
  '12 pm',
  '1 pm',
  '2 pm',
  '3 pm',
  '4 pm',
  '5 pm',
  '6 pm',
  '7 pm',
  '8 pm',
  '9 pm',
];

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function PlanGeneratorPage() {
  const router = useRouter();
  const { destination } = useParams();
  const [selectedDate, setSelectedDate] = useState(new Date().getDate());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [draggedActivity, setDraggedActivity] = useState(null);
  const [scheduledActivities, setScheduledActivities] = useState({});
  const [showTips, setShowTips] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleDragStart = (e, activity) => {
    setDraggedActivity(activity);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const getSpannedTimeSlots = (startTime, durationStr) => {
    const hours = Math.round(parseFloat(durationStr));
    const startIndex = timeSlots.indexOf(startTime);
    return timeSlots.slice(startIndex, startIndex + hours);
  };

  const handleDrop = (e, date, timeSlot) => {
    e.preventDefault();
    if (!draggedActivity) return;
    const spanned = getSpannedTimeSlots(timeSlot, draggedActivity.duration);
    if (spanned.some((slot) => scheduledActivities[date]?.[slot])) return;

    setScheduledActivities((prev) => {
      const updated = { ...(prev[date] || {}) };
      for (let slot of spanned) {
        updated[slot] = draggedActivity;
      }
      return { ...prev, [date]: updated };
    });
    setDraggedActivity(null);
  };

  const removeActivity = (date, timeSlot) => {
    setScheduledActivities((prev) => {
      const day = { ...prev[date] };
      const removedActivity = day[timeSlot];
      if (!removedActivity) return prev;
      const spanned = getSpannedTimeSlots(timeSlot, removedActivity.duration);
      for (let slot of spanned) delete day[slot];
      const newSchedule = { ...prev, [date]: day };
      if (Object.keys(day).length === 0) delete newSchedule[date];
      return newSchedule;
    });
  };

  const handleDateInput = (e) => {
    const selected = new Date(e.target.value + 'T00:00:00');
    setSelectedDate(selected.getDate());
    setSelectedMonth(selected.getMonth());
    setSelectedYear(selected.getFullYear());
  };

  const handleClearAll = () => {
    setScheduledActivities({});
    setShowClearConfirm(false);
  };

  const handleDone = () => {
    console.log(
      `Scheduled for ${months[selectedMonth]} ${selectedDate}, ${selectedYear}:`,
      scheduledActivities
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-row relative">
      {/* Back Arrow */}
      <button
        onClick={() => router.push(`/dashboard/${destination}`)}
        className="absolute top-4 left-4 z-30 p-2 bg-white shadow-md rounded-xl"
      >
        <ArrowLeft className="w-5 h-5 text-gray-600" />
      </button>

      {/* Tips Button */}
      <button
        onClick={() => setShowTips(true)}
        className="absolute top-4 right-4 z-30 p-2 bg-blue-100 rounded-full"
      >
        <Info className="w-5 h-5 text-blue-700" />
      </button>

      {/* Activities */}
      <div className="w-1/2 sm:w-1/2 bg-white pt-20 p-4 overflow-y-auto max-h-screen">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-4">
          <Plus className="w-4 h-4 text-blue-500" /> Activities
        </h2>
        <div className="space-y-3 overflow-y-auto max-h-[80vh]">
          {activities.map((activity) => (
            <div
              key={activity.id}
              draggable
              onDragStart={(e) => handleDragStart(e, activity)}
              className={`p-3 rounded-xl border-2 border-dashed cursor-move text-xs hover:shadow-md ${activity.color}`}
            >
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold">{activity.name}</h3>
                <Clock className="w-4 h-4 opacity-60" />
              </div>
              <p className="text-[10px] opacity-75">{activity.duration}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Calendar */}
      <div className="w-1/2 sm:w-1/2 pt-20 p-4 overflow-hidden">
        <div className="mb-3">
          <div className="flex items-center justify-center gap-2 mb-1">
            <button
              onClick={() =>
                setSelectedMonth((prev) => (prev === 0 ? 11 : prev - 1))
              }
              className="p-1"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <h2 className="text-lg font-bold">{months[selectedMonth]}</h2>
            <button
              onClick={() =>
                setSelectedMonth((prev) => (prev === 11 ? 0 : prev + 1))
              }
              className="p-1"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-2 mb-4">
            <button
              onClick={() =>
                setSelectedDate((prev) => (prev === 1 ? 31 : prev - 1))
              }
              className="p-1"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <p className="text-sm text-gray-600">Day {selectedDate}</p>
            <button
              onClick={() =>
                setSelectedDate((prev) => (prev === 31 ? 1 : prev + 1))
              }
              className="p-1"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          <input
            type="date"
            onChange={handleDateInput}
            className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 mb-3"
          />
        </div>

        <div className="bg-white rounded-2xl shadow border overflow-y-auto max-h-[65vh]">
          {timeSlots.map((time) => (
            <div key={time} className="grid grid-cols-6 border-t">
              <div className="col-span-2 p-2 text-xs text-gray-600 flex items-center justify-center border-r bg-gray-50">
                {time}
              </div>
              <div
                className="col-span-4 min-h-[60px] p-2 relative hover:bg-gray-50"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, selectedDate, time)}
              >
                {scheduledActivities[selectedDate]?.[time] ? (
                  <div
                    className={`rounded-xl p-3 ${scheduledActivities[selectedDate][time].color} relative group text-xs`}
                  >
                    <button
                      onClick={() => removeActivity(selectedDate, time)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100"
                    >
                      ×
                    </button>
                    <h4 className="font-semibold mb-1">
                      {scheduledActivities[selectedDate][time].name}
                    </h4>
                    <p className="opacity-75">
                      {scheduledActivities[selectedDate][time].duration}
                    </p>
                  </div>
                ) : (
                  <div className="w-full h-full border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center text-gray-400 text-xs">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={() => setShowClearConfirm(true)}
            className="px-4 py-2 text-sm text-red-600 border border-red-300 rounded-xl hover:bg-red-50"
          >
            Clear All
          </button>
          <button
            onClick={handleDone}
            className="px-4 py-2 text-sm bg-blue-500 text-white rounded-xl hover:bg-blue-600"
          >
            Done
          </button>
        </div>
      </div>

      {/* Tips Modal */}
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

      {/* Clear Confirmation Modal */}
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
              This will remove all activities from the schedule for this day.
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
