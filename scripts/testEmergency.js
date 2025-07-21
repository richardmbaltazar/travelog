import 'dotenv/config';

import { connectDB } from '../src/app/lib/mongoose.js';

import EmergencyInfo from '../src/app/models/EmergencyInfo.js';

async function testEmergencyData() {
  
  await connectDB();

  // Example nested emergency info document
  const emergencyData = {
    country: "Japan",
    cities: [
      {
        city: "Tokyo",
        contacts: [
          { type: "police",
            number: "110",
            note: "Nationwide emergency number"
        },
          { type: "ambulance",
            number: "119",
            note: "Emergency medical services" }
        ],
        embassy: {
          name: "U.S. Embassy Tokyo",
          phone: "+81 3-3224-5000",
          address: "1-10-5 Akasaka, Minato-ku, Tokyo",
          website: "https://jp.usembassy.gov"
        }
      },
    ]
  };

  console.log("Inserted emergency info:");
  console.dir(result.toObject(), { depth: null, colors: true });

}

testEmergencyData();
