// src/app/api/docs/route.js
import swaggerSpec from "../../../lib/swagger";

export async function GET() {
  return new Response(JSON.stringify(swaggerSpec), {
    headers: {
      "Content-Type": "application/json",
    },
  });
}
