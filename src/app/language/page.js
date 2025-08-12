'use client';
import { useEffect, useState } from 'react';
import { Montserrat } from 'next/font/google';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '600'],
});

export default function LanguageInfoCard({ slug, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchLanguageData() {
      try {
        const res = await fetch(`/api/language/${slug}`);

        if (!res.ok) {
          throw new Error('Failed to fetch data');
        }

        const json = await res.json();

        console.log('Fetched data:', json);

        setData(json.phrases);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchLanguageData();
  }, [slug]);

  const renderCategory = (title, phrases) => {
    if (!phrases || phrases.length === 0) return null;

    return (
      <div className="mb-4">
        <h3 className="font-semibold mb-1">{title}</h3>
        <ul className="list-disc list-inside text-sm text-gray-800">
          {phrases.map((phrase, i) => (
            <li key={i}>{phrase}</li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
      <div
        className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
          bg-[url('/logo-blurredpng')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}
      >
        <div className="overflow-y-auto h-[430px] text-xs">
          {loading ? (
            <p className="text-sm text-center mt-20">Loading...</p>
          ) : error ? (
            <p className="text-sm text-red-500 text-center mt-20">{error}</p>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="text-sm font-bold mb-1">
                  {data.name} Language Guide
                </h2>
                <p className="text-xs text-gray-600 mb-2">
                  Useful phrases for your trip.
                </p>
              </div>

              {renderCategory('Essentials', data.essentials)}
              {renderCategory('Customs & Etiquette', data.customs)}
              {renderCategory('Transportation', data.transport)}
              {renderCategory('Accommodation', data.accommodation)}
              {renderCategory('Dining', data.dining)}
              {renderCategory('Shopping', data.shopping)}
            </>
          )}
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
