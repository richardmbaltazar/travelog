import 'dotenv/config';
import {connectDB} from "../src/app/lib/mongoose.js";
import LanguagePhrase from "../src/app/models/LanguagePhrase.js";

async function testing() {
    await connectDB();

    const phrases = await LanguagePhrase.create({
        essentials: ["Hello", "Thank you"],
        customs: ["How to greet"],
        transport: ["Where is the bus stop?"],
        accommodation: ["Where is my room?"],
        dining: ["I would like a table for ..."],
        shopping: ["How much does this cost?"],
    });

    console.log("Inserted phrases:", phrases);
}

testing();