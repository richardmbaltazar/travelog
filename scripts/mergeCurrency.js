import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import fs from "fs/promises";
import path from "path";

import City from "../src/models/City.js"; // Adjust path as needed
import Country from "../src/models/Country.js"; // Adjust path as needed

const MONGODB_URI = process.env.MONGODB_URI;
const DATA_PATH = path.join(process.cwd(), "src/data/currency.json"); // Your JSON file path

async function updateCountryCurrencyFromCityJson() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    const jsonData = await fs.readFile(DATA_PATH, "utf-8");
    const cityObjects = JSON.parse(jsonData);

    for (const cityObj of cityObjects) {
      const cityName = cityObj.city;
      const iso = cityObj.iso;
      const value = cityObj.value;

      // Find city doc to get country
      const cityDoc = await City.findOne({ city: cityName });
      if (!cityDoc) {
        console.warn(`⚠️ City not found in DB: ${cityName}`);
        continue;
      }

      const countryName = cityDoc.country;

      // Update country currency fields based on JSON iso and value
      const updateResult = await Country.updateOne(
        { country: countryName },
        {
          $set: {
            "currency.name": iso,
            "currency.exchangeRate": value,
          },
        },
      );

      if (updateResult.matchedCount === 0) {
        console.warn(`⚠️ Country not found to update: ${countryName}`);
      } else {
        console.log(`✅ Updated currency for country: ${countryName}`);
      }
    }
  } catch (err) {
    console.error("❌ Error:", err);
  } finally {
    await mongoose.disconnect();
  }
}

updateCountryCurrencyFromCityJson();
