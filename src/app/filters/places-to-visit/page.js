'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Montserrat } from 'next/font/google';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '600'],
});

const dummyPlaces = [
  {
    id: 1,
    name: 'The Rabbit Hole',
    price: '$$',
    distance: 5,
    rating: 4,
    photo:
      'https://lh3.googleusercontent.com/places/ChIJo31zfVRU2YARLahgXL_5cVI/photos/ATKogpdRtS3pFOxSHcgwOKB7ML2U9a5FN86clOzFCY6g9VoCP2gxGBXaJulsih5sYZeuktgMgy3U1VeDqE87_CSakxno-U5ppM-SbeX9DpFYwE3jfZzuT75CJVZ06G-tNDcsMnI9zoMhI4dYJ4e8UkV9jtNSUrI46FFHOcC6WqSY7J-ktqKvOo7WKH3vpkY8598VM54V634BDekik4t9B5ml-rs7W-FAS0uil5ZQVx6ZiWnqxtAzUvk-KuZH5shmruPAY6wPs5h5cTN11LAmPrOuTZL32aJk23n-i5nUDcIlWJqraA=w600-h400',
  },
  { id: 2, name: 'California 2', price: '$', distance: 8, rating: 5 },
  { id: 3, name: 'California 3', price: '$$$', distance: 12, rating: 3 },
  { id: 4, name: 'California 4', price: '$$', distance: 7, rating: 5 },
  { id: 5, name: 'California 5', price: '$$', distance: 6, rating: 4 },
  { id: 6, name: 'California 6', price: '$', distance: 9, rating: 5 },
];

export default function PlacesToVisit({ onClose }) {
  const router = useRouter();

  const [filters, setFilters] = useState({
    price: '',
    distance: '',
    rating: '',
    restrictions: '',
  });

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const filteredPlaces = dummyPlaces.filter((place) => {
    return (
      (!filters.price || place.price === filters.price) &&
      (!filters.distance || place.distance <= parseInt(filters.distance)) &&
      (!filters.rating || place.rating >= parseInt(filters.rating)) &&
      (!filters.restrictions ||
        place.restrictions?.includes(filters.restrictions))
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
      <div
        className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
          bg-[url('/logo-blurredpng')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}
      >
        <div className="flex h-[430px]">
          {/* Filters Left Side (Sticky) */}
          <div className="w-[100px] text-xs pr-2 overflow-y-auto max-h-[430px]">
            <h2 className="text-sm font-semibold mb-2">Filter by:</h2>

            {/* Price */}
            <div className="mb-3">
              <p className="font-medium">Price</p>
              {['$', '$$', '$$$'].map((price) => (
                <label
                  key={price}
                  className="flex items-center gap-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={filters.price === price}
                    onChange={() =>
                      handleFilterChange(
                        'price',
                        filters.price === price ? '' : price
                      )
                    }
                  />
                  <span>{price}</span>
                </label>
              ))}
            </div>

            {/* Distance */}
            <div className="mb-3">
              <p className="font-medium">Distance</p>
              {[5, 10, 15, 20].map((range) => (
                <label
                  key={range}
                  className="flex items-center gap-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={filters.distance === range.toString()}
                    onChange={() =>
                      handleFilterChange(
                        'distance',
                        filters.distance === range.toString()
                          ? ''
                          : range.toString()
                      )
                    }
                  />
                  <span>{`< ${range}mi`}</span>
                </label>
              ))}
            </div>

            {/* Rating */}
            <div className="mb-3">
              <p className="font-medium">Rating</p>
              {[5, 4, 3, 2, 1].map((star) => (
                <label
                  key={star}
                  className="flex items-center gap-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={filters.rating === star.toString()}
                    onChange={() =>
                      handleFilterChange(
                        'rating',
                        filters.rating === star.toString()
                          ? ''
                          : star.toString()
                      )
                    }
                  />
                  <span className="text-yellow-500">{'★'.repeat(star)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Scrollable Right Section */}
          <div className="flex-1 pl-2 overflow-y-auto max-h-[430px] grid grid-cols-1 gap-2">
            {filteredPlaces.map((place) => (
              <button
                key={place.id}
                // onClick={() => router.push(`/places/${place.id}`)}
                className="border rounded shadow-sm p-2 text-center text-xs bg-white hover:bg-gray-100 transition"
              >
                <div className="h-20 mb-1">
                  {place.photo ? (
                    <img
                      src={place.photo}
                      alt={place.name}
                      className="object-cover w-full h-full rounded"
                    />
                  ) : (
                    <div className="h-16 bg-gray-300 flex items-center justify-center">
                      Photo
                    </div>
                  )}
                </div>
                <div className="font-medium">{place.name}</div>
              </button>
            ))}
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
