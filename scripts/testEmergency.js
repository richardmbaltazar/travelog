import "dotenv/config";
import { connectDB } from "../src/lib/mongoose.js";
import EmergencyInfo from "../src/models/EmergencyInfo.js";

async function testEmergencyData() {
  await connectDB();

  // Example nested emergency info document
  const emergencyData = await EmergencyInfo.create({
    country: "Japan",
    cities: [
      {
        city: "Tokyo",
        contacts: [
          {
            type: "police",
            number: "110",
            note: "Nationwide emergency number",
          },

          {
            type: "ambulance",
            number: "119",
            note: "Emergency medical services",
          },
        ],
        embassy: {
          name: "U.S. Embassy Tokyo",
          phone: "+81 3-3224-5000",
          address: "1-10-5 Akasaka, Minato-ku, Tokyo",
          website: "https://jp.usembassy.gov",
        },
      },
    ],
  });

  console.log("Test emergency info:", emergency);
}

run();
