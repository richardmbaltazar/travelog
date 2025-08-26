import { generateTripPlan } from "@/controllers/tripsController";

export async function GET(request, { params }) {
  const { tripid } = await params;

  try {
    const data = await generateTripPlan(tripid);
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
