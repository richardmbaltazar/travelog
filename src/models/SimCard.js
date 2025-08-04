const mongoose = require('mongoose');

const SimCardSchema = new mongoose.Schema({
    country: {type: String, required: true},
    carriers: [{
        name: String,
        dataPlans: [{
            dataPlans: String, // Unlimited / GBs
            durationDays: Number, // Days
            priceUSD: Number, // display price in usd
            purchaseRequirements: String // Passport requirement
        }]
    }],
    networkSpeed: String, // 4G , 5G
    registrationProcess: String
});

module.exports = mongoose.model("SimCard", SimCardSchema);