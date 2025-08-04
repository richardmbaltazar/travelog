import mongoose from 'mongoose';

const EmergencyInfoSchema = new mongoose.Schema({
  ambulance: {
    all: [String],
  },
  fire: {
    all: [String],
  },
  police: {
    all: [String],
  },
  dispatch: {
    all: [String],
  },
  member_112: Boolean,
  localOnly: Boolean,
});

const CountrySchema = new mongoose.Schema({
  country: {
    type: String,
    required: true,
    unique: true,
  },
  slug: {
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
    powerPlugType: {
      plugTypes: [String],
      voltage: Number,
      frequency: Number,
    },
  },
  emergencyInfo: EmergencyInfoSchema,
  essentialApps: [String],
  tips: [String],
});

export default mongoose.models.Country ||
  mongoose.model('Country', CountrySchema);
