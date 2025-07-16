import mongoose from 'mongoose';

<<<<<<< HEAD
<<<<<<< HEAD
// Info card schema definition
const InfoCardSchema = new mongoose.Schema({
=======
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
>>>>>>> 027da6e (added details to destination, trip, and user)
=======
// Info card schema definition
const InfoCardSchema = new mongoose.Schema({
>>>>>>> bb12188 (Tested language phrase schema and DB connection)
    emergencyNumber: String,
    currency: {
        name: String,
        exchangeRate: String,
        whereToExchange: String,
        paymentOptions: String,

    },
    travelDocuments: String, // descriptions of visa/passport requirements
<<<<<<< HEAD
    languagePhraseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LanguagePhrase'
    },
=======
    languagePhrases: LanguagePhrasesSchema,
>>>>>>> 027da6e (added details to destination, trip, and user)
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
<<<<<<< HEAD
<<<<<<< HEAD
    quickInfo: InfoCardSchema, // Embedded info cards based on spec
=======
    quickInfo: InforCardSchema, // Embedded info cards based on spec
>>>>>>> 027da6e (added details to destination, trip, and user)
=======
    quickInfo: InfoCardSchema, // Embedded info cards based on spec
>>>>>>> bb12188 (Tested language phrase schema and DB connection)
});

export default mongoose.models.Destination || mongoose.model('Destination', DestinationSchema);