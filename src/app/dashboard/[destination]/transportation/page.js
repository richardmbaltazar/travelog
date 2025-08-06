'use client';
import React, { useState } from 'react';
import {
  X,
  MapPin,
  Star,
  Clock,
  DollarSign,
  ExternalLink,
  Navigation,
  Train,
  Bus,
  Plane,
  Phone,
  Globe,
  ChevronRight,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

const TransitPage = () => {
  const [selectedStation, setSelectedStation] = useState(null);
  const { destination } = useParams();
  const router = useRouter();

  const transitStations = [
    {
      id: 1,
      name: 'Downtown Metro Station',
      address: '123 City Center, Los Angeles, CA',
      rating: 4.5,
      reviews: 1200,
      description:
        'Central hub for subway and local trains serving downtown and beyond.',
      hours: 'Mon–Fri: 5:00 AM – 12:00 AM | Sat–Sun: 6:00 AM – 2:00 AM',
      cost: '$',
      type: 'metro',
      services: ['Subway', 'Local Trains', 'Express Routes'],
      amenities: ['WiFi', 'Restrooms', 'Accessibility', 'Parking'],
      mapUrl: '#',
      websiteUrl: '#',
    },
    {
      id: 2,
      name: 'City Bus Terminal',
      address: '456 Transit Blvd, Los Angeles, CA',
      rating: 4.2,
      reviews: 850,
      description: 'Major bus stop connecting local and regional routes.',
      hours: 'Open 24 hours daily',
      cost: '$',
      type: 'bus',
      services: ['Local Routes', 'Regional Routes', 'Express Lines'],
      amenities: ['24/7 Service', 'Security', 'Ticket Booth', 'Waiting Area'],
      mapUrl: '#',
      websiteUrl: '#',
    },
    {
      id: 3,
      name: 'LAX Airport Shuttle',
      address: '789 Airport Way, Los Angeles, CA',
      rating: 4.7,
      reviews: 2150,
      description:
        'Direct shuttle service to LAX with multiple departure times.',
      hours: 'Daily: 4:00 AM – 11:30 PM',
      cost: '$$',
      type: 'airport',
      services: ['Airport Shuttle', 'Luggage Assistance', 'Express Service'],
      amenities: [
        'Luggage Storage',
        'Air Conditioning',
        'WiFi',
        'Real-time Tracking',
      ],
      mapUrl: '#',
      websiteUrl: '#',
    },
  ];

  const getTransitIcon = (type) => {
    switch (type) {
      case 'metro':
        return <Train className="w-5 h-5" />;
      case 'bus':
        return <Bus className="w-5 h-5" />;
      case 'airport':
        return <Plane className="w-5 h-5" />;
      default:
        return <Train className="w-5 h-5" />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'metro':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'bus':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'airport':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            Transit Information
          </h1>
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200"
          >
            <span className="font-medium">Close</span>
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="space-y-6">
          {transitStations.map((station) => (
            <div
              key={station.id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-300"
            >
              {/* Station Header */}
              <div className="p-6 border-b border-gray-50">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div
                        className={`p-2 rounded-lg border ${getTypeColor(station.type)}`}
                      >
                        {getTransitIcon(station.type)}
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">
                          {station.name}
                        </h2>
                        <div className="flex items-center space-x-1 text-gray-600 mt-1">
                          <MapPin className="w-4 h-4" />
                          <span className="text-sm">{station.address}</span>
                        </div>
                      </div>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center space-x-2 mb-3">
                      <div className="flex items-center space-x-1 bg-yellow-50 px-3 py-1 rounded-full">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-semibold text-gray-900">
                          {station.rating}
                        </span>
                        <span className="text-gray-600 text-sm">
                          ({station.reviews})
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 text-gray-600">
                        <DollarSign className="w-4 h-4" />
                        <span className="font-medium">{station.cost}</span>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-gray-700 mb-4">{station.description}</p>

                    {/* Hours */}
                    <div className="flex items-start space-x-2 text-sm">
                      <Clock className="w-4 h-4 text-gray-500 mt-0.5" />
                      <span className="text-gray-600">{station.hours}</span>
                    </div>
                  </div>
                </div>

                {/* Services & Amenities */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">
                      Services
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {station.services.map((service, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-100"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">
                      Amenities
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {station.amenities.map((amenity, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-gray-50 text-gray-700 text-xs font-medium rounded-full border border-gray-200"
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 mt-6">
                  <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200">
                    <Navigation className="w-4 h-4" />
                    <span className="font-medium">View Map</span>
                  </button>

                  <button className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                    <Globe className="w-4 h-4" />
                    <span className="font-medium">Website</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>

                  <button className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200">
                    <Phone className="w-4 h-4" />
                    <span className="font-medium">Contact</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Action Bar */}
        <div className="mt-8 p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">
                Need More Help?
              </h3>
              <p className="text-sm text-gray-600">
                Get real-time transit updates and route planning.
              </p>
            </div>
            <button className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200">
              <span className="font-medium">Get Directions</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransitPage;
