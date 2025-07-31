'use client';
import React from 'react';
import { Montserrat } from 'next/font/google';
import { FaStar } from 'react-icons/fa';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '600'],
});

const dummyTransportOptions = [
  {
    placeId: '1',
    place: {
      displayName: { text: 'Downtown Metro Station', languageCode: 'en' },
      formattedAddress: '123 City Center, Los Angeles, CA',
      rating: 4.5,
      userRatingCount: 1200,
      priceLevel: '$',
      googleMapsUri: 'https://maps.google.com/?q=metro',
      websiteUri: 'https://metro.la.gov',
      editorialSummary: {
        text: 'Central hub for subway and local trains serving downtown and beyond.',
        languageCode: 'en',
      },
      regularOpeningHours: {
        weekdayDescriptions: [
          'Mon–Fri: 5:00 AM – 12:00 AM',
          'Sat–Sun: 6:00 AM – 2:00 AM',
        ],
      },
    },
  },
  {
    placeId: '2',
    place: {
      displayName: { text: 'City Bus Terminal', languageCode: 'en' },
      formattedAddress: '456 Transit Blvd, Los Angeles, CA',
      rating: 4.2,
      userRatingCount: 850,
      priceLevel: '$',
      googleMapsUri: 'https://maps.google.com/?q=bus+terminal',
      websiteUri: 'https://latransit.com',
      editorialSummary: {
        text: 'Major bus stop connecting local and regional routes.',
        languageCode: 'en',
      },
      regularOpeningHours: {
        weekdayDescriptions: ['Open 24 hours daily'],
      },
    },
  },
  {
    placeId: '3',
    place: {
      displayName: { text: 'LAX Airport Shuttle', languageCode: 'en' },
      formattedAddress: 'LAX Terminal Pickup Area',
      rating: 3.9,
      userRatingCount: 300,
      priceLevel: '$$',
      googleMapsUri: 'https://maps.google.com/?q=lax+shuttle',
      websiteUri: 'https://flylax.com/shuttle',
      editorialSummary: {
        text: 'Shuttle service between airport terminals and city centers.',
        languageCode: 'en',
      },
      regularOpeningHours: {
        weekdayDescriptions: ['Daily: 24 hours'],
      },
    },
  },
];

const Transportation = ({
  transportOptions = dummyTransportOptions,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
      <div
        className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
        bg-[url('/logo-blurredpng')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}
      >
        <div className="overflow-y-auto h-[390px] pr-1">
          {transportOptions.length === 0 ? (
            <p className="text-sm text-gray-500">
              No transportation data available.
            </p>
          ) : (
            transportOptions.map(({ placeId, place }) => (
              <div
                key={placeId}
                className="border rounded p-2 mb-2 bg-white shadow-sm text-xs"
              >
                <div className="font-semibold text-sm">
                  {place.displayName?.text || 'Unnamed'}
                </div>
                <div className="text-gray-600">
                  {place.formattedAddress || 'No address'}
                </div>
                <div className="flex items-center gap-1 text-yellow-500 mt-1">
                  <FaStar className="inline" size={12} />
                  <span className="text-black">
                    {place.rating || 'N/A'} ({place.userRatingCount || 0})
                  </span>
                </div>
                <div className="text-gray-700 mt-1">
                  {place.editorialSummary?.text || 'No description'}
                </div>
                <div className="text-gray-600 mt-1">
                  <span className="font-medium">Hours:</span>{' '}
                  {place.regularOpeningHours?.weekdayDescriptions?.join(
                    ' | '
                  ) || 'N/A'}
                </div>
                <div className="text-gray-600 mt-1">
                  <span className="font-medium">Cost:</span>{' '}
                  {place.priceLevel || 'N/A'}
                </div>
                <div className="mt-1">
                  {place.googleMapsUri && (
                    <a
                      href={place.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline mr-2"
                    >
                      Map
                    </a>
                  )}
                  {place.websiteUri && (
                    <a
                      href={place.websiteUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline"
                    >
                      Website
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <button
          onClick={onClose}
          className="absolute bottom-[-25px] right-2 text-md text-black hover:text-black"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default Transportation;
