import mongoose from 'mongoose';

// Schema for storing emergency information by country
const EmergencyInfoSchema = new mongoose.Schema({
    country: {
        type: String,
        required: true, // Country is required
    },
    emergencyNumbers: {
        police: String,
        ambulance: String,
        fire: String,
    },
    embassy: {
        name: String,
        phone: String,
        address: String,
    },
});

export default mongoose.models.EmergencyInfo || mongoose.model('EmergencyInfo', EmergencyInfoSchema);