import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import Country from "../src/models/Country.js";
import path from "path";
import fs from "fs/promises";
import countryToISO from "../src/utils/countryToISO.js";

import City from "../src/models/City.js";

const MONGODB_URI = process.env.MONGODB_URI;

async function updateCountryDocuments() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    const dataPath = path.join(process.cwd(), "./src/data/documents.json");
    const jsonData = await fs.readFile(dataPath, "utf-8");
    const documentsArray = JSON.parse(jsonData);

    const entries = Array.isArray(documentsArray)
      ? documentsArray
      : [documentsArray];

    for (const entry of entries) {
      const { destinationId, requirements } = entry;

      console.log("Current: " + destinationId);

      const iso = countryToISO[destinationId];

      const result = await Country.findOneAndUpdate(
        { country: destinationId },
        {
          country: destinationId,
          countryISO: iso,
          documents: requirements,
        },
        { new: true, upsert: true },
      );

      if (result) {
        console.log(`✅ Updated documents for: ${destinationId}`);
      } else {
        console.warn(`⚠️ No country found with name: ${destinationId}`);
      }
    }
  } catch (err) {
    console.error("❌ Error updating documents:", err);
  } finally {
    await mongoose.disconnect();
  }
}

async function removeCurrencyField() {
  try {
    const conn = await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✅ Connected to MongoDB");

    const docsWithCurrency = await City.find({ currency: { $exists: true } });
    console.log(`Found ${docsWithCurrency.length} docs with 'currency' field.`);

    const result = await mongoose.connection
      .collection("cities")
      .updateMany({ currency: { $exists: true } }, { $unset: { currency: 1 } });
    console.log("Native MongoDB update result:", result);
    console.log("✅ Update result:", result);
  } catch (err) {
    console.error("❌ Error:", err);
  } finally {
    console.log("Model connection name:", City.db.name);
    console.log("Active mongoose connection name:", mongoose.connection.name);
    await mongoose.disconnect();
  }
}
