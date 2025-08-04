import mongoose from 'mongoose';
const { Schema } = mongoose;

const PowerOutletSchema = new Schema({
  country: { type: String, required: true, unique: true },
  plugTypes: { type: [String], required: true },
  voltage: { type: Number, required: true },
  frequency: { type: Number, required: true },
  adapterAvailability: { type: String, required: true }
});

const PowerOutlet = mongoose.model('PowerOutlet', PowerOutletSchema);
export default PowerOutlet;