import { connectDB } from "@/app/lib/mongoose";
import User from "@/app/models/User";

// usage: given a uid, update to new email, name, profile picture
// body json: { uid, email?, name?, profilePicture? }
export async function POST(req) {
  const body = await req.json();
  const { uid, email, name, profilePicture } = body;

  try {
    await connectDB();
    const user = await User.findOne({ uid: uid });

    if (!user) {
      return new Response(JSON.stringify({ message: "User not found" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (email) user.email = email;
    if (name) user.name = name;
    if (profilePicture) user.profilePicture = profilePicture;

    await user.save();

    return new Response(
      JSON.stringify({ message: "User profile successfully updated" }),
      {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: "Failed to update user profile" }),
      {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
