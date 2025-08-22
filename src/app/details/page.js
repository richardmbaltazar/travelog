"use client";
import React from "react";
import { Montserrat } from "next/font/google";
import { useRouter } from "next/navigation";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "600"],
});

const dummyData = {
  place: {
    displayName: { text: "Test Place" },
    formattedAddress: "123 Test Street, Test City, TS 12345",
    rating: 4.5,
    priceLevel: "$$",
    photos: [
      {
        photoUri: "https://via.placeholder.com/300x150",
        name: "Dummy Photo",
      },
    ],
    regularOpeningHours: {
      weekdayDescriptions: ["Mon-Fri: 10am - 10pm", "Sat-Sun: 9am - 11pm"],
    },
    editorialSummary: {
      text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    },
  },
};

export default function DetailCard({ data = dummyData, onClose = () => {} }) {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  const {
    displayName,
    formattedAddress,
    rating,
    priceLevel,
    photos,
    regularOpeningHours,
    editorialSummary,
  } = data.place;

  const getStars = (rating) =>
    "★".repeat(Math.round(rating || 0)).padEnd(5, "☆");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
      <div
        className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
            bg-[url('/logo-blurredpng')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}
      >
        {/* Content */}
        <div className="flex flex-col h-[430px] justify-between">
          <div className="text-xs overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center mb-2">
              <button
                onClick={handleBack}
                className="text-xl hover:text-blue-500"
                aria-label="Back"
              >
                ←
              </button>
              <h2 className="text-sm font-semibold">
                {displayName?.text || "Details"}
              </h2>
              <button className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded-full">
                Save
              </button>
            </div>

            {/* Image or Placeholder */}
            <div className="w-full h-32 bg-gray-300 rounded flex items-center justify-center text-sm mb-2">
              {photos?.[0]?.photoUri ? (
                <img
                  src={photos[0].photoUri}
                  alt="place"
                  className="w-full h-full object-cover rounded"
                />
              ) : (
                "No Photo Available"
              )}
            </div>

            {/* Address */}
            {formattedAddress && (
              <p className="text-xs font-medium mb-2">{formattedAddress}</p>
            )}

            {/* Description */}
            <div className="text-xs text-gray-700 mb-4">
              {editorialSummary?.text || "No summary available"}
            </div>
          </div>

          {/* Info Footer */}
          <div className="text-xs flex flex-col gap-1 pt-2 border-t border-gray-200 mt-2">
            <div className="flex justify-between">
              <span>
                Rating:{" "}
                <span className="text-yellow-500">{getStars(rating)}</span>
              </span>
              <span>Price: {priceLevel || "N/A"}</span>
            </div>
            <div>
              <p className="font-semibold">Open Hours:</p>
              {regularOpeningHours?.weekdayDescriptions?.length > 0 ? (
                <ul className="list-disc list-inside">
                  {regularOpeningHours.weekdayDescriptions.map((desc, i) => (
                    <li key={i}>{desc}</li>
                  ))}
                </ul>
              ) : (
                "No time details available"
              )}
            </div>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute bottom-[-25px] right-2 text-md text-black hover:text-black"
        >
          Close
        </button>
      </div>
    </div>
  );
}
