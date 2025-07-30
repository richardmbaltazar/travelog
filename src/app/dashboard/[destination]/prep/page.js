'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  FileText,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Clock,
  MapPin,
  Info,
  Smartphone,
  Wallet,
  Phone,
  Zap,
  ShieldCheck,
  Lightbulb,
  ArrowLeft,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PrepPage() {
  const { destination } = useParams();
  const [activeTab, setActiveTab] = useState('documents');
  const [showExchangeCalc, setShowExchangeCalc] = useState(false);
  const [amount, setAmount] = useState('100');

  const router = useRouter();

  const destinationData = {
    country: decodeURIComponent(destination),
    city: 'Los Angeles',
    currency: 'JPY',
    currencySymbol: '\u00a5',
    flag: '\ud83c\uddfa\ud83c\uddf8',
  };

  const userCurrency = { code: 'USD', symbol: '$' };
  const exchangeRate = 149.85;
  const lastUpdated = '2 hours ago';

  const documents = [
    {
      type: 'Passport',
      required: true,
      status: 'required',
      validityNeeded: '6+ months',
      notes: 'Must be valid for at least 6 months from entry date',
      icon: <FileText className="w-5 h-5" />,
      color: 'bg-[#fa6e50]',
    },
    {
      type: 'Visa',
      required: false,
      status: 'not_required',
      validityNeeded: '90 days tourist stay',
      notes: 'US citizens can stay up to 90 days visa-free for tourism',
      icon: <FileText className="w-5 h-5" />,
      color: 'bg-[#bc8cf2]',
    },
    {
      type: 'Travel Insurance',
      required: false,
      status: 'recommended',
      validityNeeded: 'Trip duration',
      notes: 'Highly recommended for medical emergencies',
      icon: <FileText className="w-5 h-5" />,
      color: 'bg-[#c6f755]',
    },
    {
      type: 'Emergency Contact Numbers',
      required: true,
      status: 'required',
      validityNeeded: 'Local & international',
      notes: 'Save local emergency numbers like 911 and embassy contacts',
      icon: <Phone className="w-5 h-5" />,
      color: 'bg-[#a2dbfa]',
    },
    {
      type: 'Power Outlet & Voltage',
      required: false,
      status: 'recommended',
      validityNeeded: '120V / Type A & B',
      notes: 'Bring a universal adapter if needed',
      icon: <Zap className="w-5 h-5" />,
      color: 'bg-[#6ec5f8]',
    },
    {
      type: 'Common Scams',
      required: false,
      status: 'recommended',
      validityNeeded: 'Stay vigilant',
      notes: 'Beware of fake tickets, overcharging, and street distractions',
      icon: <ShieldCheck className="w-5 h-5" />,
      color: 'bg-[#3ca1da]',
    },
    {
      type: 'Traveler Tips',
      required: false,
      status: 'recommended',
      validityNeeded: 'General advice',
      notes:
        'Keep valuables safe, carry a copy of your ID, learn basic phrases',
      icon: <Lightbulb className="w-5 h-5" />,
      color: 'bg-[#1f77a2]',
    },
  ];

  const currencyInfo = {
    exchangeRate,
    trend: 'up',
    trendPercent: '+2.3%',
    bestExchangeSpots: [
      '7-Eleven ATMs',
      'Japan Post Bank',
      'Airport currency exchange',
    ],
    paymentMethods: {
      cash: { accepted: 'Widely used', icon: <Wallet /> },
      card: { accepted: 'Major cities only', icon: <CreditCard /> },
      mobile: { accepted: 'Limited (IC cards)', icon: <Smartphone /> },
    },
    tips: [
      'Cash is still king in Japan - carry yen',
      '7-Eleven ATMs accept foreign cards',
      "Many places don't accept credit cards",
    ],
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'required':
        return 'text-red-600 bg-red-50';
      case 'recommended':
        return 'text-amber-600 bg-amber-50';
      case 'not_required':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'required':
        return <AlertTriangle className="w-4 h-4" />;
      case 'not_required':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const formatCurrency = (value, currency) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(value);
  };

  return (
    <div className="w-full min-h-screen bg-[#fefaf6] px-4 py-6">
      <div className="w-full max-w-screen-sm mx-auto bg-white px-4 py-5 sm:px-6 rounded-2xl shadow-lg border border-gray-100">
        <button
          onClick={() => router.push(`/dashboard/${destination}`)}
          className="flex items-center text-sm text-blue-600 hover:underline mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div className="flex items-center space-x-3">
            <div className="text-3xl">{destinationData.flag}</div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                {destinationData.country}
              </h2>
              <p className="text-gray-600 flex items-center text-sm">
                <MapPin className="w-4 h-4 mr-1" />
                {destinationData.city}
              </p>
            </div>
          </div>
          <div className="text-sm text-gray-600 flex items-center sm:text-right">
            <Clock className="w-4 h-4 mr-1" />
            Last updated: {lastUpdated}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mb-6 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('documents')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'documents'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-2" />
            Documents
          </button>
          <button
            onClick={() => setActiveTab('currency')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'currency'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <CreditCard className="w-4 h-4 inline mr-2" />
            Currency
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'documents' ? (
          <div className="space-y-4">
            {documents.map((doc, i) => (
              <div
                key={i}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-sm"
              >
                <div className="flex space-x-3 items-start">
                  <div className="text-gray-600 mt-1">{doc.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-semibold text-gray-900">
                        {doc.type}
                      </h4>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                          doc.status
                        )}`}
                      >
                        {getStatusIcon(doc.status)}
                        <span className="ml-1 capitalize">
                          {doc.status.replace('_', ' ')}
                        </span>
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      <strong>Validity:</strong> {doc.validityNeeded}
                    </p>
                    <p className="text-sm text-gray-500">{doc.notes}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                1 {userCurrency.code} = {destinationData.currencySymbol}
                {exchangeRate.toFixed(2)}
              </h3>
              <div className="text-sm text-gray-600 flex items-center">
                <RefreshCw className="w-4 h-4 mr-1" /> {lastUpdated}
              </div>
            </div>
            <div>
              <button
                onClick={() => setShowExchangeCalc(!showExchangeCalc)}
                className="text-blue-600 hover:underline text-sm"
              >
                {showExchangeCalc ? 'Hide' : 'Show'} Calculator
              </button>
              {showExchangeCalc && (
                <div className="mt-3 flex items-center space-x-4">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="border px-2 py-1 rounded-md w-32"
                  />
                  <span>=</span>
                  <span className="text-blue-600 font-semibold">
                    {formatCurrency(
                      amount * exchangeRate,
                      destinationData.currency
                    )}
                  </span>
                </div>
              )}
            </div>

            <div>
              <h4 className="font-semibold text-gray-800 mb-2">
                Payment Methods
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.entries(currencyInfo.paymentMethods).map(
                  ([method, { accepted, icon }]) => (
                    <div
                      key={method}
                      className="border border-gray-200 rounded-lg p-4 text-center"
                    >
                      <div className="flex justify-center mb-2 text-gray-700">
                        {icon}
                      </div>
                      <div className="font-medium capitalize">{method}</div>
                      <div className="text-sm text-gray-500">{accepted}</div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
