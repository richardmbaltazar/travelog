import 'dotenv/config'; // Load environment variables
import { connectDB } from "../src/app/lib/mongoose.js"; // Existing DB utility
import User from "../src/app/models/User.js"; // User model

async function testUser() {
  await connectDB();

  const user = await User.create({
    name: "Hieu Le",
    email: "hil004@ucsd.edu",
    password: "test1234", 
    profilePicture: "https://www.istockphoto.com/photos/thumbs-up-emoji",
  });

  console.log("Inserted user:", user);
}

testUser();
