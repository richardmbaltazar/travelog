import mongoose from 'mongoose';

// Language phrases schema, separated into different categories
const LanguagePhrasesSchema = new mongoose.Schema({
    essentials: [String],
    customs: [String],
    transport: [String],
    accommodation: [String],
    dining: [String],
    shopping: [String],
});

// Export as collection/model
export default mongoose.models.LanguagePhrase || mongoose.model ('LanguagePhrase', LanguagePhrasesSchema);