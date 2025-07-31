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
    name: 'Food 1',
    price: '$$',
    distance: 5,
    rating: 4,
    restrictions: ['Nut Allergy'],
  },
  {
    id: 2,
    name: 'Food 2',
    price: '$',
    distance: 8,
    rating: 5,
    restrictions: [],
  },
  {
    id: 3,
    name: 'Food 3',
    price: '$$$',
    distance: 12,
    rating: 3,
    restrictions: ['Nut Allergy'],
  },
  {
    id: 4,
    name: 'Food 4',
    price: '$$',
    distance: 7,
    rating: 5,
    restrictions: [],
  },
  {
    id: 5,
    name: 'Food 5',
    price: '$$',
    distance: 6,
    rating: 4,
    restrictions: [],
  },
  {
    id: 6,
    name: 'Food 6',
    price: '$',
    distance: 9,
    rating: 5,
    restrictions: ['Nut Allergy'],
  },
];

export default function PlacesToVisit({ onClose }) {
  const router = useRouter();

  const [filters, setFilters] = useState({
    price: '',
    distance: '',
    rating: '',
    restrictions: [],
  });

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleCheckboxArrayChange = (field, value) => {
    setFilters((prev) => {
      const current = prev[field];
      return {
        ...prev,
        [field]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      };
    });
  };

  const handleMultiSelectChange = (e) => {
    const selectedOptions = Array.from(
      e.target.selectedOptions,
      (option) => option.value
    );
    setFilters((prev) => ({ ...prev, restrictions: selectedOptions }));
  };

  const filteredPlaces = dummyPlaces.filter((place) => {
    return (
      (!filters.price || place.price === filters.price) &&
      (!filters.distance || place.distance <= parseInt(filters.distance)) &&
      (!filters.rating || place.rating >= parseInt(filters.rating)) &&
      (filters.restrictions.length === 0 ||
        filters.restrictions.some((r) => place.restrictions.includes(r)))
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

            {/* Restrictions */}
            <div className="mb-3">
              <p className="font-medium">Diet Restrictions</p>

              <div className="flex flex-col mb-2 gap-1">
                <input
                  type="text"
                  placeholder="Type restriction"
                  className="border rounded-full px-2 py-1 text-xs flex-1"
                  value={filters.restrictionsInput || ''}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      restrictionsInput: e.target.value,
                    }))
                  }
                />
                <button
                  className="bg-blue-500 text-white px-2 py-1 rounded-full text-xs"
                  onClick={() => {
                    const newRestriction = (
                      filters.restrictionsInput || ''
                    ).trim();
                    if (
                      newRestriction &&
                      !filters.restrictions.includes(newRestriction)
                    ) {
                      setFilters((prev) => ({
                        ...prev,
                        restrictions: [...prev.restrictions, newRestriction],
                        restrictionsInput: '',
                      }));
                    }
                  }}
                >
                  Add
                </button>
              </div>

              {/* Tag display with remove option */}
              <div className="flex flex-wrap gap-1">
                {filters.restrictions.map((item) => (
                  <div
                    key={item}
                    className="flex items-center text-xs bg-gray-200 rounded-full px-2 py-1"
                  >
                    {item}
                    <button
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          restrictions: prev.restrictions.filter(
                            (r) => r !== item
                          ),
                        }))
                      }
                      className="ml-1 text-black hover:text-red-500"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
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
