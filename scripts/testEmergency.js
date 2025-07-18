import 'dotenv/config';
import {connectDB} from '../src/app/lib/mongoose.js';
import EmergencyInfo from '../src/app/models/EmergencyInfo.js';

async function testEmergencyData() {
    await connectDB(); // Connect to MongoDB

    // Create a sample emergency record for Japan
    const data = await EmergencyInfo.create({
        country: "Japan",
        emergencyNumbers: {
            police: "110",
            ambulance: "119",
            fire: "119",
        },
        embassy: {
            name: "U.S. Embassy Tokyo",
            phone: "+81-3-3224-5000",
            address: "Tokyo 107-8420, Japan",
        },
    });

    console.log("Inserted emergency info:", data);
}

testEmergencyData(); // test
