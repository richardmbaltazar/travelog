import mongoose from 'mongoose';

// Info card schema definition
const InfoCardSchema = new mongoose.Schema({
    emergencyNumber: String,
    currency: {
        name: String,
        exchangeRate: String,
        whereToExchange: String,
        paymentOptions: String,

    },
    travelDocuments: String, // descriptions of visa/passport requirements
    languagePhraseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LanguagePhrase'
    },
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
    quickInfo: InfoCardSchema, // Embedded info cards based on spec
});

export default mongoose.models.Destination || mongoose.model('Destination', DestinationSchema);