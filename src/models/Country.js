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

const SimSchema = new mongoose.Schema({
  carriers: [
    {
      name: String,
      dataPlans: [
        {
          dataPlans: String,
          durationDays: Number,
          priceUSD: Number,
          purchaseRequirements: String,
        },
      ],
    },
  ],
  networkSpeed: String,
  registrationProcess: String,
});

const TipsSchema = new mongoose.Schema(
  {
    category: String,
    description: String,
  },
  { _id: false }
);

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
    simOptions: SimSchema,
    powerPlugType: {
      plugTypes: [String],
      voltage: Number,
      frequency: Number,
    },
  },
  emergencyInfo: EmergencyInfoSchema,
  essentialApps: [String],
  tips: {
    climateInfo: [TipsSchema],
    healthInfo: [TipsSchema],
    lawAndCultureInfo: [TipsSchema],
    safetyInfo: [TipsSchema],
  },
});

export default mongoose.models.Country ||
  mongoose.model('Country', CountrySchema);
