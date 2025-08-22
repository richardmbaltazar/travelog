import axios from "axios";
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";
dotenv.config();

const __dirname = path.resolve();

async function loadCities() {
  const data = await fs.readFile(
    path.join(__dirname, "src/data/cities.json"),
    "utf-8",
  );
  return JSON.parse(data);
}

async function fetchDestinationSummaries(dryRun = true) {
  const cities = await loadCities();

  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db("destination");
    const collection = db.collection("destinationDesription");

    for (const { city, country } of cities) {
      const title = encodeURIComponent(`${city}, ${country}`);
      const summaryURL = `https://en.wikipedia.org/api/rest_v1/page/summary/${title}`;

      try {
        const res = await axios.get(summaryURL);
        const data = res.data;

        const doc = {
          city,
          country,
          summary: data.extract,
          image: data.thumbnail?.source || null,
        };

        if (dryRun) {
          console.log(doc);
        } else {
          await collection.updateOne(
            { city, country },
            { $set: doc },
            { upsert: true },
          );
          console.log(`Inserted ${city}`);
        }
      } catch (err) {
        console.warn(
          `Failed to fetch summary for ${city}:`,
          err.response?.status,
        );
      }
    }
  } catch (e) {
    console.error("MongoDB error:", e);
  } finally {
    await client.close();
  }
}

fetchDestinationSummaries(false);
