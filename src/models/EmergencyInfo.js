import mongoose from "mongoose";

// Schema for emergency contact (police, ambulance, etc)
const EmergencyContactSchema = new mongoose.Schema(
  {
    type: String,
    number: String,
    note: String,
  },
  { _id: false },
);

// Schema for city emergency info
const CityEmergencySchema = new mongoose.Schema(
  {
    city: String,
    language: [String],
    currency: String,
    contacts: [EmergencyContactSchema],
  },
  { _id: false },
);

// Main schema for storing emergency info per country
const EmergencyInfoSchema = new mongoose.Schema({
  country: {
    type: String,
    required: true,
  },
  cities: [CityEmergencySchema],
});

export default mongoose.models.EmergencyInfo ||
  mongoose.model("EmergencyInfo", EmergencyInfoSchema);
