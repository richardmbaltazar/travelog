import mongoose from 'mongoose';

// Schema for emergency contact (fire, police, ambulance, etc)
const EmergencyContactSchema = new mongoose.Schema({
    type: String, // police, ambulance, fire
    number: String,
    note: String, // Available 9am - 5pm
}, {_id: false});

// Schema for embassy info
const EmbassySchema = new mongoose.Schema({
    name: String,
    phone: String,
    address: String,
    website: String,
}, {_id: false});

// Schema for city emergency
const CityEmergencySchema = new mongoose.Schema({
    city: String,
    contacts: [EmergencyContactSchema],
    embassy: EmbassySchema,
}, {_id: false});

// Schema for main emergency info
const EmergencyInfoSchema = new mongoose.Schema({
    country: {
        type: String,
        required: true,
    },
    cities: [CityEmergencySchema]
});

export default mongoose.models.EmergencyInfo || mongoose.model('EmergencyInfo', EmergencyInfoSchema);