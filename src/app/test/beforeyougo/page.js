'use client';
import React, { useState } from 'react';
import BeforeYouGoCard from '../../before-you-go/beforeYouGoCard';

const TestInfoPage = () => {
  const [showCard, setShowCard] = useState(true);

  const destination = {
    name: "Tokyo",
    country: "Japan",
    quickInfo: {
      currency: {
        exchangeRate: "145.3",
        name: "Yen",
        whereToExchange: "Airport, banks, convenience stores",
        paymentOptions: "Cash, Credit Cards, Suica"
      },
      travelDocuments: "Visa-free for 90 days for U.S. citizens.",
      internet: {
        powerPlugType: "A/B"
      },
      tipsAndScams: "Beware of fake taxi drivers and overpriced tours."
    }
  };

  const emergencyInfo = {
    emergencyNumbers: {
      police: "110",
      ambulance: "119",
      fire: "119"
    },
    embassy: {
      name: "U.S. Embassy in Tokyo",
      phone: "+81-3-3224-5000",
      address: "1-10-5 Akasaka, Minato-ku, Tokyo 107-8420, Japan"
    }
  };

  return (
    <div>
      {showCard && (
        <BeforeYouGoCard
          destination={destination}
          emergencyInfo={emergencyInfo}
          onClose={() => setShowCard(false)}
        />
      )}
    </div>
  );
};

export default TestInfoPage;
