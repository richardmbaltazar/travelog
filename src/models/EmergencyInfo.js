import mongoose from 'mongoose';

// Schema for Service
const ServiceSchema = new mongoose.Schema({
  all: { type: [String], default: []},
  gsm: {type: String, default: null},
  fixed: {type: String, default: null},
}, {_id: false});

const EmergencyInfoSchema = new mongoose.Schema({
  country: {
    type: String,
    required: true,
    unique: true,
  },
  slug: {
    type: String,
    required: true,
    unique: true
  },
  emergencyInfo: {
    ambulance: ServiceSchema,
    fire: ServiceSchema,
    police: ServiceSchema,
    dispatch: ServiceSchema,
    member_112: Boolean,
    localOnly: Boolean,
    nodata: Boolean,
  }
});

export default mongoose.models.EmergencyInfo ||
  mongoose.model('EmergencyInfo', EmergencyInfoSchema);
