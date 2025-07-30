import mongoose from 'mongoose';

const CountrySchema = new mongoose.Schema({
  country: {
    type: String,
    required: true,
    unique: true,
  },
  countryISO: {
    type: String,
    required: true,
    unique: true,
  },
  documents: [
    {
      requirement: String,
      description: [String],
    },
  ],
  currency: {
    name: String,
    exchangeRate: Number,
  },
  internet: {
    simOptions: String,
    powerPlugType: [String],
  },
  timeZone: String,
  essentialApps: [String],
  tips: [String],
});

export default mongoose.models.Country ||
  mongoose.model('Country', CountrySchema);
