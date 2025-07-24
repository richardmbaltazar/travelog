import { connectDB } from "@/app/lib/mongoose";
import User from "@/app/models/User";

// return user data
// body json: { uid }
export async function POST(request) {
  const body = await request.json();
  const { uid } = body;

  try {
    await connectDB();
    const user = await User.findOne({ uid: uid });

    if (!user) {
      return new Response(JSON.stringify({ message: "User not found " }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ user }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: "Unable to fetch user data!" }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  }
}
