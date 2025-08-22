import dotenv from "dotenv";
dotenv.config();
import axios from "axios";
import { MongoClient } from "mongodb";
import fs from "fs/promises";
import path from "path";

const __dirname = path.resolve();

async function loadCities() {
  const data = await fs.readFile(
    path.join(__dirname, "src/data/cities.json"),
    "utf-8",
  );
  return JSON.parse(data);
}

const cities = await loadCities();
console.log(cities);

console.log("CURRENCY_API_KEY:", process.env.CURRENCY_API_KEY);
console.log("MONGODB_URI:", process.env.MONGODB_URI);

const API_KEY = process.env.CURRENCY_API_KEY;
const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI environment variable is not set");
}

const uniqueCurrencies = [...new Set(cities.map((city) => city.currency))];
console.log(uniqueCurrencies);

const cityCurrencyMap = {};
cities.forEach(({ city, currency }) => {
  cityCurrencyMap[city] = currency;
});

async function fetchSelectedCurrencyData() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db("travel");
    const collection = db.collection("currency");

    const currencyCodes = uniqueCurrencies.join(",");

    const url =
      "https://api.currencyapi.com/v3/latest?apikey=cur_live_N6excb27YqjzQYEzxt8Ivq1bXfc8MoOkotZaHCum";
    const res = await axios.get(url);
    const data = res.data.data;

    await collection.deleteMany({
      iso: { $in: Object.values(cityCurrencyMap) },
    });

    const docs = Object.entries(cityCurrencyMap).map(([city, iso]) => ({
      city,
      iso,
      name: data[iso]?.name || "Unknown",
      value: data[iso]?.value || 1,
    }));

    await collection.insertMany(docs);
    console.log("Selected currency data inserted");
  } catch (err) {
    console.error("Error:", err);
  } finally {
    await client.close();
  }
}

fetchSelectedCurrencyData();
