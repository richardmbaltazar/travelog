import { putPlanner } from "@/controllers/tripsController";

export async function PUT(request) {
  const authHeader = request.headers.get("authorization") || "";

  try {
    const { tripId, placeId } = await request.json();
    const data = await putPlanner(authHeader, tripId, placeId);

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || "Server error" }),
      {
        status: err.status || 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
