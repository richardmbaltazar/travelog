import React from 'react';
import { Montserrat } from 'next/font/google';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '600'],
});

const BeforeYouGoCard = ({ destination, emergencyInfo, onClose }) => {
  const {
    quickInfo = {},
    name = '',
    country = '',
  } = destination || {};
  
  const {
    emergencyNumbers = {},
    embassy = {},
  } = emergencyInfo || {};

  return (
  <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-white/50">
    <div className={`relative w-[320px] max-h-[480px] bg-white text-left text-black px-6 pt-4 pb-12 
      bg-[url('/logo-blurred.png')] bg-no-repeat bg-center bg-[length:250px] ${montserrat.className}`}>

      <div className="overflow-y-auto max-h-[430px] pr-1">
        <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Currency Exchange Rate:</p>
        <div className="pl-2 text-[15px] space-y-1">
          <p>1$ = {quickInfo?.currency?.exchangeRate || 'N/A'} {quickInfo?.currency?.name || ''}</p>
          <p>Where to exchange: {quickInfo?.currency?.whereToExchange || 'N/A'}</p>
          <p>Payment options: {quickInfo?.currency?.paymentOptions || 'N/A'}</p>
        </div>
      </div>

      <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Travel Documents Requirements:</p>
        <div className="pl-2 text-[15px]">
          <p>{quickInfo?.travelDocuments || 'N/A'}</p>
        </div>
      </div>

      <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Emergency Contact Numbers:</p>
        <div className="pl-2 text-[15px] space-y-1">
          <p>Police: {emergencyNumbers?.police || 'N/A'}</p>
          <p>Ambulance: {emergencyNumbers?.ambulance || 'N/A'}</p>
          <p>Fire: {emergencyNumbers?.fire || 'N/A'}</p>
        </div>
      </div>

      <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Embassy Information:</p>
        <div className="pl-2 text-[15px] space-y-1">
          <p>{embassy?.name || 'N/A'}</p>
          <p>Phone: {embassy?.phone || 'N/A'}</p>
          <p>Address: {embassy?.address || 'N/A'}</p>
        </div>
      </div>

      <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Power Outlet Types and Voltage:</p>
        <div className="pl-2 text-[15px]">
          <p>Type: {quickInfo?.internet?.powerPlugType || 'N/A'}</p>
        </div>
      </div>

      <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Common Scams:</p>
        <div className="pl-2 text-[15px]">
          <p>{quickInfo?.tipsAndScams || 'N/A'}</p>
        </div>
      </div>

      <div className="text-[16px] pb-6 leading-relaxed">
        <p className="font-semibold text-[18px] mb-1">Traveler Tips:</p>
        <div className="pl-2 text-[15px]">
          <p>Drink water</p>
        </div>
      </div>
      </div>

      <button
        onClick={onClose}
        className="absolute bottom-[-25] right-2 text-md text-black hover:text-black"
      >
        Close
      </button>
    </div>
  </div>
  );
};

//change traveler tips data when

export default BeforeYouGoCard;