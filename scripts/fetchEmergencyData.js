// scripts/fetchEmergencyData.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";
import EmergencyInfo from "../src/app/models/EmergencyInfo.js";
import countryToISO from "../src/utils/countryToISO.js";

// Load environment variables from .env
dotenv.config();

// Function to call the emergency number API
async function fetchEmergencyData(isoCode) {
  const response = await fetch(
    `https://emergencynumberapi.com/api/country/${isoCode}`,
  );
  if (!response.ok) throw new Error(`Failed API call for ${isoCode}`);
  const data = await response.json();
  return data.data; // contains array of emergency services
}

// Main function to automate data fetching and storage
async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");

  const filePath = path.join(process.cwd(), "src/data/cities.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const parsed = JSON.parse(raw);
  const cities = parsed.cities;

  const grouped = {}; // group cities under their country

  for (const entry of cities) {
    const { city, country, language, currency } = entry;
    const isoCode = countryToISO[country];
    if (!isoCode) {
      console.warn(`Skipping ${country} — no ISO code`);
      continue;
    }

    try {
      const emergencyData = await fetchEmergencyData(isoCode);
      console.log("Response for ${country}:", emergencyData);
      const contacts = emergencyData.map((item) => ({
        type: item.type,
        number: item.number,
        note: item.note || "",
      }));

      if (!grouped[country]) {
        grouped[country] = [];
      }

      grouped[country].push({
        city,
        language,
        currency,
        contacts,
      });
    } catch (err) {
      console.error(`Error for ${country}:`, err.message);
    }
  }

  // Save to MongoDB
  for (const [country, cities] of Object.entries(grouped)) {
    const doc = new EmergencyInfo({ country, cities });
    await doc.save();
    console.log("Saved:", country);
  }

  await mongoose.disconnect();
  console.log("Done and disconnected");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
