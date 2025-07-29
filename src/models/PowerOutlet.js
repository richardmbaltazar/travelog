const mongoose = require('mongoose');

const PowerOutletSchema = new mongoose.Schema({
    country: {type: String, required: true},
    plugTypes: [String], // Type A / C
    voltage: {type: Number, required: true},
    frequency: {type: Number, required: true}, 
    adapterAvailability: {type: String, enum: ['Common', 'Limited']}
});

module.exports = mongoose.model('PowerOutlet', PowerOutletSchema);

