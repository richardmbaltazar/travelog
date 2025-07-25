import mongoose from 'mongoose';

// Language phrases schema, separated into different categories
const LanguagePhrasesSchema = new mongoose.Schema({
    essentials: [String],
    customs: [String],
    transport: [String],
    accomodation: [String],
    dining: [String],
    shopping: [String],
}, {_id: false}); // No separate _id for each phrase group

// Info card schema definition
const InforCardSchema = new mongoose.Schema({
    emergencyNumber: String,
    currency: {
        name: String,
        exchangeRate: String,
        whereToExchange: String,
        paymentOptions: String,

    },
    travelDocuments: String, // descriptions of visa/passport requirements
    languagePhrases: LanguagePhrasesSchema,
    internet: {
        simOptions: String,
        powerPlugType: String,
    },
    localInfo: {
        holiday: String,
        weather: String,
        time: String
    },
    essentialApps: String,
    tipsAndScams: String,
}, {_id: false}); // No separate _id for each card

// Destination schema def
const DestinationSchema = new mongoose.Schema({
    name: String,
    country: String,
    city: String,
    visaRequired: Boolean,
    recommendedPlaces: [String],
    quickInfo: InforCardSchema, // Embedded info cards based on spec
});

export default mongoose.models.Destination || mongoose.model('Destination', DestinationSchema);