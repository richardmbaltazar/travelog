import mongoose from 'mongoose';

const CitySchema = new mongoose.Schema({
  city: {
    type: String,
    required: true,
    unique: true,
  },
  country: {
    type: String,
    required: true,
  },
  language: [String],
  timeZone: String,
  summary: String,
  image: String,
  transportation: String,
});

export default mongoose.models.City || mongoose.model('City', CitySchema);
