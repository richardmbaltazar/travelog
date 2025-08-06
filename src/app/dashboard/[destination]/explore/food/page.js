'use client';
import React, { useState } from 'react';
import { Search, Filter, MapPin, Star, DollarSign, Plus } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

const FoodFilterApp = () => {
  const router = useRouter();
  const { destination } = useParams();
  const [filters, setFilters] = useState({
    price: [],
    distance: [],
    rating: [],
    dietRestriction: '',
  });

  const [searchTerm, setSearchTerm] = useState('');

  const handleFilterChange = (category, value) => {
    setFilters((prev) => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter((item) => item !== value)
        : [...prev[category], value],
    }));
  };

  const handleDietRestrictionChange = (value) => {
    setFilters((prev) => ({ ...prev, dietRestriction: value }));
  };

  const clearAllFilters = () => {
    setFilters({
      price: [],
      distance: [],
      rating: [],
      dietRestriction: '',
    });
  };

  const foodItems = [
    {
      id: 1,
      name: 'Artisan Pizza Co.',
      image:
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
      rating: 4.8,
      price: '$',
      distance: '0.3 mi',
      cuisine: 'Italian',
    },
    {
      id: 2,
      name: 'Green Bowl Cafe',
      image:
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop',
      rating: 4.6,
      price: '$$',
      distance: '0.7 mi',
      cuisine: 'Healthy',
    },
    {
      id: 3,
      name: 'Sushi Zen',
      image:
        'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400&h=300&fit=crop',
      rating: 4.9,
      price: '$$$',
      distance: '1.2 mi',
      cuisine: 'Japanese',
    },
    {
      id: 4,
      name: 'Burger Junction',
      image:
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
      rating: 4.4,
      price: '$',
      distance: '0.5 mi',
      cuisine: 'American',
    },
    {
      id: 5,
      name: 'Pasta Palace',
      image:
        'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop',
      rating: 4.7,
      price: '$$',
      distance: '0.9 mi',
      cuisine: 'Italian',
    },
    {
      id: 6,
      name: 'Taco Libre',
      image:
        'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400&h=300&fit=crop',
      rating: 4.5,
      price: '$',
      distance: '0.4 mi',
      cuisine: 'Mexican',
    },
  ];

  const filteredItems = foodItems.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesPrice =
      filters.price.length === 0 || filters.price.includes(item.price);

    const itemDistanceValue = parseFloat(item.distance); // e.g., 0.7 from '0.7 mi'
    const matchesDistance =
      filters.distance.length === 0 ||
      filters.distance.some((d) => {
        const max = parseInt(d.replace(/<\s?|\s?mi/g, ''));
        return itemDistanceValue < max;
      });

    const matchesRating =
      filters.rating.length === 0 ||
      filters.rating.some((r) => item.rating >= r);

    const matchesDiet =
      !filters.dietRestriction.trim() ||
      item.tags.some((tag) =>
        tag.toLowerCase().includes(filters.dietRestriction.toLowerCase())
      );

    return (
      matchesSearch &&
      matchesPrice &&
      matchesDistance &&
      matchesRating &&
      matchesDiet
    );
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex h-screen">
        {/* Sidebar Filter Panel */}
        <div className="flex-[1] min-w-[180px] max-w-[300px] bg-white shadow-lg border-r border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-blue-600" />
                <h2 className="text-md font-semibold text-gray-900">Filters</h2>
              </div>
              <button
                onClick={clearAllFilters}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear all
              </button>
            </div>
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search restaurants..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Price Filter */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <DollarSign className="w-4 h-4 mr-2 text-gray-600" />
                Price Range
              </h3>
              <div className="space-y-2">
                {['$', '$$', '$$$'].map((price) => (
                  <label
                    key={price}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.price.includes(price)}
                      onChange={() => handleFilterChange('price', price)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-gray-900">
                      {price}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Distance Filter */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <MapPin className="w-4 h-4 mr-2 text-gray-600" />
                Distance
              </h3>
              <div className="space-y-2">
                {['< 5mi', '< 10mi', '< 15mi', '< 20mi'].map((distance) => (
                  <label
                    key={distance}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.distance.includes(distance)}
                      onChange={() => handleFilterChange('distance', distance)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-gray-900">
                      {distance}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Rating Filter */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center">
                <Star className="w-4 h-4 mr-2 text-gray-600" />
                Rating
              </h3>
              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <label
                    key={rating}
                    className="flex items-center space-x-3 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={filters.rating.includes(rating)}
                      onChange={() => handleFilterChange('rating', rating)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-1">
                      {[...Array(rating)].map((_, i) => (
                        <Star
                          key={i}
                          className="w-3 h-3 fill-yellow-400 text-yellow-400"
                        />
                      ))}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Diet Restrictions */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Diet Restrictions
              </h3>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Type restriction..."
                  /* value={filters.dietRestriction}  */
                  /* onChange={(e) => handleDietRestrictionChange(e.target.value)} */
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                <button className="flex items-center space-x-2 px-3 py-2 text-xs text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200">
                  <Plus className="w-4 h-4" />
                  <span>Add restriction</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-[3] flex flex-col">
          <div className="bg-white border-b border-gray-200 px-6 py-4 relative">
            {/* Back Button */}
            <button
              onClick={() => router.push(`/dashboard/${destination}`)}
              className="absolute left-6 top-1/2 -translate-y-1/2 text-lg font-bold"
            >
              &lt;
            </button>

            {/* Centered Title */}
            <h1 className="text-xl font-semibold text-gray-900 text-center">
              Restaurants
            </h1>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200"
                >
                  <div className="aspect-[4/3] bg-gray-200 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900 flex-1">
                        {item.name}
                      </h3>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full ml-2">
                        {item.cuisine}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-gray-700 font-medium">
                          {item.rating}
                        </span>
                        <span className="text-gray-400">•</span>
                        <span className="text-gray-600">{item.price}</span>
                      </div>
                      <div className="flex items-center text-gray-600">
                        <MapPin className="w-3 h-3 mr-1" />
                        <span className="text-xs">{item.distance}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoodFilterApp;
